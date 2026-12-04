import crypto from 'node:crypto';
import { z } from 'zod';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

const RazorpayOrderSchema = z.object({
  id: z.string().min(1),
  amount: z.number().int().positive(),
  currency: z.string().min(1),
  status: z.string().min(1),
});

const RazorpayPaymentSchema = z.object({
  id: z.string().min(1),
  order_id: z.string().nullable().optional(),
  amount: z.number().int().positive(),
  currency: z.string().min(1),
  status: z.string().min(1),
});

export interface RazorpayCredentials {
  keyId: string;
  keySecret: string;
}

export function getRazorpayCredentials(): RazorpayCredentials {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    throw new Error('RAZORPAY_NOT_CONFIGURED');
  }
  return { keyId, keySecret };
}

function razorpayAuthHeader(creds: RazorpayCredentials): string {
  return `Basic ${Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64')}`;
}

export interface CreatedRazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
  keyId: string;
}

export async function createRazorpayOrder(input: {
  amountPaise: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<CreatedRazorpayOrder> {
  const creds = getRazorpayCredentials();
  const response = await fetch(`${RAZORPAY_API_BASE}/orders`, {
    method: 'POST',
    headers: {
      Authorization: razorpayAuthHeader(creds),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: input.amountPaise,
      currency: input.currency ?? 'INR',
      receipt: input.receipt.slice(0, 40),
      notes: input.notes,
    }),
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    throw new Error('RAZORPAY_ORDER_CREATION_FAILED');
  }

  const parsed = RazorpayOrderSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error('RAZORPAY_INVALID_RESPONSE');
  }

  return {
    id: parsed.data.id,
    amount: parsed.data.amount,
    currency: parsed.data.currency,
    status: parsed.data.status,
    keyId: creds.keyId,
  };
}

export function verifyRazorpayPaymentSignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const { keySecret } = getRazorpayCredentials();
  const normalized = input.signature.trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalized)) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', keySecret)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(normalized, 'hex');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: Buffer | string,
  signature: string | undefined,
): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    throw new Error('RAZORPAY_WEBHOOK_NOT_CONFIGURED');
  }
  if (!signature) return false;

  const normalized = signature.trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalized)) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(normalized, 'hex');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export interface VerifiedRazorpayPayment {
  paymentId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  status: 'captured';
}

export async function verifyAndCaptureRazorpayPayment(input: {
  paymentId: string;
  expectedOrderId: string;
  expectedAmountPaise: number;
  expectedCurrency?: string;
}): Promise<VerifiedRazorpayPayment> {
  const creds = getRazorpayCredentials();
  const expectedCurrency = input.expectedCurrency ?? 'INR';
  const paymentUrl = `${RAZORPAY_API_BASE}/payments/${encodeURIComponent(input.paymentId)}`;

  const response = await fetch(paymentUrl, {
    method: 'GET',
    headers: {
      Authorization: razorpayAuthHeader(creds),
    },
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    if (response.status === 404 || response.status === 400) {
      throw new Error('RAZORPAY_PAYMENT_NOT_FOUND');
    }
    throw new Error('RAZORPAY_VERIFICATION_FAILED');
  }

  const parsed = RazorpayPaymentSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error('RAZORPAY_INVALID_RESPONSE');
  }

  let payment = parsed.data;
  if (payment.order_id !== input.expectedOrderId) {
    throw new Error('RAZORPAY_ORDER_MISMATCH');
  }
  if (payment.amount !== input.expectedAmountPaise || payment.currency !== expectedCurrency) {
    throw new Error('RAZORPAY_AMOUNT_MISMATCH');
  }

  if (payment.status === 'authorized') {
    const captureResponse = await fetch(`${paymentUrl}/capture`, {
      method: 'POST',
      headers: {
        Authorization: razorpayAuthHeader(creds),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.expectedAmountPaise,
        currency: expectedCurrency,
      }),
      signal: AbortSignal.timeout(12_000),
    });

    if (!captureResponse.ok) {
      throw new Error('RAZORPAY_CAPTURE_FAILED');
    }
    const captured = RazorpayPaymentSchema.safeParse(await captureResponse.json());
    if (!captured.success) {
      throw new Error('RAZORPAY_INVALID_RESPONSE');
    }
    payment = captured.data;
  }

  if (payment.status !== 'captured') {
    throw new Error('RAZORPAY_PAYMENT_NOT_CAPTURED');
  }

  return {
    paymentId: payment.id,
    orderId: input.expectedOrderId,
    amountPaise: payment.amount,
    currency: payment.currency,
    status: 'captured',
  };
}
