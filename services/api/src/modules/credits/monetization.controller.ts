import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { authMiddleware } from '../auth/auth.middleware.js';
import { db } from '../../db/index.js';
import { conversations, messages } from '../../db/schema.js';
import { AIOrchestratorService } from '../ai/ai-orchestrator.service.js';
import { CreditService, CREDIT_PACKS } from './credit.service.js';
import {
  createRazorpayOrder,
  verifyAndCaptureRazorpayPayment,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from './razorpay.service.js';

const router = Router();

const ChatSendSchema = z.object({
  conversationId: z.string().uuid().optional(),
  conversation_id: z.string().uuid().optional(),
  content: z.string().min(1).max(500),
});

const CreateOrderSchema = z.object({
  product_id: z.string().min(1).max(100),
});

const VerifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().min(1).max(256),
});

router.post('/chat/send', authMiddleware, async (req: Request, res: Response) => {
  const parsed = ChatSendSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Message text must contain 1 to 500 characters.' },
    });
  }
  const userId = req.user!.id;

  let reservationActive = false;
  try {
    const reservation = await CreditService.reserveChatSlot(userId);
    if (!reservation.reserved) {
      return res.status(402).json({
        error: {
          code: 'INSUFFICIENT_CREDITS',
          message: 'You need at least 1 credit to send a chat message.',
          requiredCredits: 1,
          remainingCredits: reservation.remainingCredits,
        },
      });
    }
    reservationActive = true;

    const conversationId = parsed.data.conversationId || parsed.data.conversation_id;
    let activeConversationId = conversationId;
    if (activeConversationId) {
      const owned = await db.query.conversations.findFirst({
        where: (row, { and, eq }) => and(eq(row.id, activeConversationId!), eq(row.userId, userId), eq(row.isDeleted, false)),
      });
      if (!owned) {
        reservationActive = false;
        await CreditService.refundChatReservation(userId).catch(() => undefined);
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Conversation not found.' } });
      }
    } else {
      const [created] = await db.insert(conversations).values({ userId, title: parsed.data.content.slice(0, 35) || 'New Reflection' }).returning();
      activeConversationId = created.id;
    }

    await db.insert(messages).values({ conversationId: activeConversationId!, sender: 'user', content: parsed.data.content });
    let assistantMessageId: string | undefined;
    try {
      const result = await AIOrchestratorService.execute({
        userId,
        conversationId: activeConversationId!,
        userMessage: parsed.data.content,
        preferredName: req.user?.preferredName,
      });
      assistantMessageId = result.message.id;
      const cost = Math.max(1, Math.ceil(result.message.content.length / 1000));
      const debit = await CreditService.finalizeChatReservation(userId, result.message.id, cost);
      reservationActive = false;
      if (!debit.charged) {
        await db.delete(messages).where(eq(messages.id, result.message.id));
        return res.status(402).json({
          error: {
            code: 'INSUFFICIENT_CREDITS',
            message: `This reply needs ${cost} credits.`,
            requiredCredits: cost,
            remainingCredits: debit.remainingCredits,
          },
        });
      }
      return res.status(200).json({
        data: {
          conversationId: activeConversationId,
          message: result.message,
          creditsDeducted: cost,
          remainingCredits: debit.remainingCredits,
        },
      });
    } catch (error) {
      if (assistantMessageId) await db.delete(messages).where(eq(messages.id, assistantMessageId)).catch(() => undefined);
      throw error;
    }
  } catch (error: any) {
    if (reservationActive) {
      reservationActive = false;
      await CreditService.refundChatReservation(userId).catch(() => undefined);
    }
    if (error?.message === 'USER_NOT_FOUND') {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in again to continue.' } });
    }
    return res.status(503).json({
      error: { code: 'CHAT_SEND_FAILED', message: 'The reply could not be completed. No credits were deducted.' },
    });
  }
});

router.get('/billing/packs', authMiddleware, async (_req: Request, res: Response) => {
  return res.status(200).json({
    data: {
      currency: 'INR',
      packs: Object.values(CREDIT_PACKS),
    },
  });
});

router.post('/billing/razorpay/create-order', authMiddleware, async (req: Request, res: Response) => {
  const parsed = CreateOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'A valid product_id is required.' },
    });
  }

  const pack = CREDIT_PACKS[parsed.data.product_id];
  if (!pack) {
    return res.status(400).json({
      error: { code: 'INVALID_PRODUCT', message: 'This credit pack is not available.' },
    });
  }

  const userId = req.user!.id;
  try {
    await CreditService.initWallet(userId);
    const receipt = `rcpt_${userId.replace(/-/g, '').slice(0, 12)}_${Date.now()}`;
    const order = await createRazorpayOrder({
      amountPaise: pack.amountPaise,
      currency: 'INR',
      receipt,
      notes: {
        userId,
        productId: pack.id,
        credits: String(pack.credits),
      },
    });

    await CreditService.createRazorpayOrderRecord({
      razorpayOrderId: order.id,
      userId,
      productId: pack.id,
      credits: pack.credits,
      amountPaise: order.amount,
      currency: order.currency,
    });

    return res.status(200).json({
      data: {
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        key_id: order.keyId,
        product_id: pack.id,
        pack_name: pack.label,
        credits: pack.credits,
        prefill: {
          name: req.user?.displayName || req.user?.preferredName || 'Seeker',
          email: req.user?.email || undefined,
        },
      },
    });
  } catch (error: any) {
    if (error?.message === 'USER_NOT_FOUND') {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Sign in again to continue.' } });
    }
    if (error?.message === 'RAZORPAY_NOT_CONFIGURED') {
      return res.status(503).json({
        error: { code: 'RAZORPAY_NOT_CONFIGURED', message: 'Razorpay payment gateway is not configured.' },
      });
    }
    return res.status(503).json({
      error: { code: 'RAZORPAY_ORDER_FAILED', message: 'Could not create payment order. Please try again.' },
    });
  }
});

router.post('/billing/razorpay/verify-payment', authMiddleware, async (req: Request, res: Response) => {
  const parsed = VerifyPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Order ID, payment ID, and signature are required.' },
    });
  }

  const {
    razorpay_order_id: razorpayOrderId,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature,
  } = parsed.data;
  const userId = req.user!.id;

  try {
    await CreditService.initWallet(userId);

    const signatureValid = verifyRazorpayPaymentSignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });
    if (!signatureValid) {
      return res.status(400).json({
        error: { code: 'INVALID_PAYMENT_SIGNATURE', message: 'Payment signature verification failed.' },
      });
    }

    const orderRecord = await CreditService.getRazorpayOrderRecord(razorpayOrderId);
    if (!orderRecord) {
      return res.status(404).json({
        error: { code: 'RAZORPAY_ORDER_NOT_FOUND', message: 'Payment order was not found.' },
      });
    }
    if (orderRecord.userId !== userId) {
      return res.status(403).json({
        error: { code: 'RAZORPAY_ORDER_ACCOUNT_MISMATCH', message: 'This payment order belongs to a different account.' },
      });
    }

    await verifyAndCaptureRazorpayPayment({
      paymentId: razorpayPaymentId,
      expectedOrderId: razorpayOrderId,
      expectedAmountPaise: orderRecord.amountPaise,
      expectedCurrency: orderRecord.currency,
    });

    const applied = await CreditService.applyRazorpayPayment({
      razorpayOrderId,
      razorpayPaymentId,
      expectedUserId: userId,
    });

    return res.status(200).json({
      data: {
        credits_added: applied.creditsAdded,
        remaining_credits: applied.remainingCredits,
        duplicate: !applied.credited,
      },
    });
  } catch (error: any) {
    const errors: Record<string, { status: number; message: string }> = {
      RAZORPAY_NOT_CONFIGURED: { status: 503, message: 'Razorpay payment verification is not configured.' },
      RAZORPAY_PAYMENT_NOT_FOUND: { status: 400, message: 'Razorpay did not find this payment.' },
      RAZORPAY_ORDER_NOT_FOUND: { status: 404, message: 'Payment order was not found.' },
      RAZORPAY_ORDER_ACCOUNT_MISMATCH: { status: 403, message: 'This payment order belongs to a different account.' },
      RAZORPAY_ORDER_MISMATCH: { status: 400, message: 'Payment does not match the created order.' },
      RAZORPAY_AMOUNT_MISMATCH: { status: 400, message: 'Payment amount does not match the selected pack.' },
      RAZORPAY_PAYMENT_NOT_CAPTURED: { status: 409, message: 'Payment has not been captured yet.' },
      RAZORPAY_CAPTURE_FAILED: { status: 503, message: 'Payment could not be captured.' },
      RAZORPAY_ORDER_ALREADY_PAID: { status: 409, message: 'This order has already been paid with another payment.' },
      RAZORPAY_PAYMENT_ALREADY_USED: { status: 409, message: 'This payment has already been redeemed.' },
      RAZORPAY_VERIFICATION_FAILED: { status: 503, message: 'Razorpay verification could not be reached.' },
    };
    const known = errors[error?.message];
    return res.status(known?.status ?? 503).json({
      error: {
        code: error?.message || 'PAYMENT_VERIFY_FAILED',
        message: known?.message || 'The payment could not be verified.',
      },
    });
  }
});

router.post('/billing/razorpay/webhook', async (req: Request, res: Response) => {
  const signature = req.header('x-razorpay-signature');
  const rawBody: Buffer | string | undefined = (req as any).rawBody;
  if (!rawBody) {
    return res.status(400).json({ error: { code: 'INVALID_WEBHOOK_BODY', message: 'Raw body is required.' } });
  }

  try {
    const valid = verifyRazorpayWebhookSignature(rawBody, signature);
    if (!valid) {
      return res.status(401).json({ error: { code: 'INVALID_WEBHOOK_SIGNATURE', message: 'Invalid webhook signature.' } });
    }
  } catch (error: any) {
    if (error?.message === 'RAZORPAY_WEBHOOK_NOT_CONFIGURED') {
      return res.status(503).json({ error: { code: 'RAZORPAY_WEBHOOK_NOT_CONFIGURED', message: 'Webhook verification is not configured.' } });
    }
    return res.status(500).json({ error: { code: 'WEBHOOK_ERROR', message: 'Could not verify webhook.' } });
  }

  const event = req.body as {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string; amount?: number; currency?: string; status?: string } };
      order?: { entity?: { id?: string } };
    };
  };

  if (event?.event !== 'payment.captured' && event?.event !== 'order.paid') {
    return res.status(200).json({ received: true, ignored: true });
  }

  const payment = event.payload?.payment?.entity;
  const orderId = payment?.order_id || event.payload?.order?.entity?.id;
  const paymentId = payment?.id;
  if (!orderId || !paymentId) {
    return res.status(200).json({ received: true, ignored: true });
  }

  try {
    const orderRecord = await CreditService.getRazorpayOrderRecord(orderId);
    if (!orderRecord) {
      return res.status(200).json({ received: true, ignored: true });
    }

    await verifyAndCaptureRazorpayPayment({
      paymentId,
      expectedOrderId: orderId,
      expectedAmountPaise: orderRecord.amountPaise,
      expectedCurrency: orderRecord.currency,
    });

    await CreditService.applyRazorpayPayment({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
    });

    return res.status(200).json({ received: true });
  } catch {
    return res.status(503).json({ error: { code: 'WEBHOOK_PROCESSING_FAILED', message: 'Retry webhook delivery.' } });
  }
});

export default router;
