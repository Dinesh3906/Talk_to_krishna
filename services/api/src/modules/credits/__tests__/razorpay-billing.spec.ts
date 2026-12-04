import crypto from 'node:crypto';
import express from 'express';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  createRazorpayOrder,
  verifyAndCaptureRazorpayPayment,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../razorpay.service.js';
import monetizationRouter from '../monetization.controller.js';
import { CreditService } from '../credit.service.js';

vi.mock('../../auth/auth.middleware.js', () => ({
  authMiddleware: (req: any, res: any, next: () => void) => {
    if (!req.headers.authorization?.startsWith('Bearer ')) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing token.' } });
    }
    req.user = {
      id: req.headers['x-test-user'] || '11111111-1111-4111-8111-111111111111',
      email: 'seeker@example.invalid',
      displayName: 'Arjuna',
    };
    next();
  },
}));

vi.mock('../../../db/index.js', () => ({
  db: { query: { conversations: { findFirst: vi.fn() } }, insert: vi.fn(), delete: vi.fn() },
  pool: { connect: vi.fn(), query: vi.fn() },
}));
vi.mock('../../../db/schema.js', () => ({ conversations: {}, messages: {} }));
vi.mock('../../ai/ai-orchestrator.service.js', () => ({ AIOrchestratorService: { execute: vi.fn() } }));

const TEST_KEY_ID = 'rzp_test_synthetic_key';
const TEST_KEY_SECRET = 'synthetic_razorpay_secret_value';
const TEST_WEBHOOK_SECRET = 'synthetic_webhook_secret_value';
const realFetch = globalThis.fetch.bind(globalThis);

function mockRazorpayFetch(responder: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url.startsWith('https://api.razorpay.com/')) {
      return responder(url, init);
    }
    return realFetch(input, init);
  });
}

function signPayment(orderId: string, paymentId: string, secret = TEST_KEY_SECRET): string {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

function signWebhook(body: string, secret = TEST_WEBHOOK_SECRET): string {
  return crypto.createHmac('sha256', secret).update(body).digest('hex');
}

describe('razorpay.service', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('fails closed when Razorpay credentials are missing', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', '');
    vi.stubEnv('RAZORPAY_KEY_SECRET', '');
    await expect(createRazorpayOrder({ amountPaise: 2900, receipt: 'rcpt_1' })).rejects.toThrow('RAZORPAY_NOT_CONFIGURED');
    expect(() => verifyRazorpayPaymentSignature({ orderId: 'order_1', paymentId: 'pay_1', signature: 'a'.repeat(64) }))
      .toThrow('RAZORPAY_NOT_CONFIGURED');
  });

  it('verifies valid HMAC-SHA256 payment signatures and rejects forged ones', () => {
    vi.stubEnv('RAZORPAY_KEY_ID', TEST_KEY_ID);
    vi.stubEnv('RAZORPAY_KEY_SECRET', TEST_KEY_SECRET);

    const validSig = signPayment('order_123', 'pay_456');
    expect(verifyRazorpayPaymentSignature({ orderId: 'order_123', paymentId: 'pay_456', signature: validSig })).toBe(true);
    expect(verifyRazorpayPaymentSignature({ orderId: 'order_123', paymentId: 'pay_456', signature: '0'.repeat(64) })).toBe(false);
    expect(verifyRazorpayPaymentSignature({ orderId: 'order_123', paymentId: 'pay_456', signature: 'not-hex' })).toBe(false);
  });

  it('verifies webhook signatures fail-closed', () => {
    expect(() => verifyRazorpayWebhookSignature('{"event":"payment.captured"}', 'a'.repeat(64)))
      .toThrow('RAZORPAY_WEBHOOK_NOT_CONFIGURED');

    vi.stubEnv('RAZORPAY_WEBHOOK_SECRET', TEST_WEBHOOK_SECRET);
    const payload = '{"event":"payment.captured"}';
    const sig = signWebhook(payload);
    expect(verifyRazorpayWebhookSignature(payload, sig)).toBe(true);
    expect(verifyRazorpayWebhookSignature(payload, 'f'.repeat(64))).toBe(false);
    expect(verifyRazorpayWebhookSignature(payload, undefined)).toBe(false);
  });

  it('creates an order via Razorpay REST API', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', TEST_KEY_ID);
    vi.stubEnv('RAZORPAY_KEY_SECRET', TEST_KEY_SECRET);

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ id: 'order_abc', amount: 7900, currency: 'INR', status: 'created' }), { status: 200 }),
    );

    const order = await createRazorpayOrder({ amountPaise: 7900, receipt: 'rcpt_test_1', notes: { userId: 'u1' } });
    expect(order).toEqual({ id: 'order_abc', amount: 7900, currency: 'INR', status: 'created', keyId: TEST_KEY_ID });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.razorpay.com/v1/orders');
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      `Basic ${Buffer.from(`${TEST_KEY_ID}:${TEST_KEY_SECRET}`).toString('base64')}`,
    );
  });

  it('captures authorized payments and rejects order/amount mismatches', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', TEST_KEY_ID);
    vi.stubEnv('RAZORPAY_KEY_SECRET', TEST_KEY_SECRET);

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: 'pay_1', order_id: 'order_1', amount: 2900, currency: 'INR', status: 'authorized',
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: 'pay_1', order_id: 'order_1', amount: 2900, currency: 'INR', status: 'captured',
      }), { status: 200 }));

    const verified = await verifyAndCaptureRazorpayPayment({
      paymentId: 'pay_1',
      expectedOrderId: 'order_1',
      expectedAmountPaise: 2900,
    });
    expect(verified).toEqual({
      paymentId: 'pay_1',
      orderId: 'order_1',
      amountPaise: 2900,
      currency: 'INR',
      status: 'captured',
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({
      id: 'pay_2', order_id: 'order_other', amount: 2900, currency: 'INR', status: 'captured',
    }), { status: 200 }));
    await expect(verifyAndCaptureRazorpayPayment({
      paymentId: 'pay_2',
      expectedOrderId: 'order_1',
      expectedAmountPaise: 2900,
    })).rejects.toThrow('RAZORPAY_ORDER_MISMATCH');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(JSON.stringify({
      id: 'pay_3', order_id: 'order_1', amount: 100, currency: 'INR', status: 'captured',
    }), { status: 200 }));
    await expect(verifyAndCaptureRazorpayPayment({
      paymentId: 'pay_3',
      expectedOrderId: 'order_1',
      expectedAmountPaise: 2900,
    })).rejects.toThrow('RAZORPAY_AMOUNT_MISMATCH');
  });
});

describe('monetization Razorpay routes', () => {
  const app = express();
  app.use(express.json({
    verify: (req, _res, buf) => {
      (req as any).rawBody = buf;
    },
  }));
  app.use('/api/v1', monetizationRouter);

  let server: ReturnType<typeof app.listen>;
  let baseUrl = '';

  beforeAll(async () => {
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('returns credit packs from GET /billing/packs', async () => {
    const res = await fetch(`${baseUrl}/billing/packs`, {
      headers: { Authorization: 'Bearer token' },
    });
    const body = await res.json() as any;
    expect(res.status).toBe(200);
    expect(body.data.currency).toBe('INR');
    expect(body.data.packs).toHaveLength(3);
  });

  it('creates an order for a valid pack and persists the order record', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', TEST_KEY_ID);
    vi.stubEnv('RAZORPAY_KEY_SECRET', TEST_KEY_SECRET);

    vi.spyOn(CreditService, 'initWallet').mockResolvedValue({ credits: 25 });
    const saveOrderSpy = vi.spyOn(CreditService, 'createRazorpayOrderRecord').mockResolvedValue();
    mockRazorpayFetch(() => new Response(JSON.stringify({ id: 'order_99', amount: 7900, currency: 'INR', status: 'created' }), { status: 200 }));

    const res = await fetch(`${baseUrl}/billing/razorpay/create-order`, {
      method: 'POST',
      headers: { Authorization: 'Bearer token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: 'krishna_credits_90' }),
    });
    const body = await res.json() as any;

    expect(res.status).toBe(200);
    expect(body.data).toMatchObject({
      order_id: 'order_99',
      amount: 7900,
      currency: 'INR',
      key_id: TEST_KEY_ID,
      product_id: 'krishna_credits_90',
      credits: 90,
    });
    expect(saveOrderSpy).toHaveBeenCalledWith({
      razorpayOrderId: 'order_99',
      userId: '11111111-1111-4111-8111-111111111111',
      productId: 'krishna_credits_90',
      credits: 90,
      amountPaise: 7900,
      currency: 'INR',
    });
  });

  it('rejects invalid signatures before calling Razorpay or crediting wallet', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', TEST_KEY_ID);
    vi.stubEnv('RAZORPAY_KEY_SECRET', TEST_KEY_SECRET);
    vi.spyOn(CreditService, 'initWallet').mockResolvedValue({ credits: 25 });
    const applySpy = vi.spyOn(CreditService, 'applyRazorpayPayment');

    const res = await fetch(`${baseUrl}/billing/razorpay/verify-payment`, {
      method: 'POST',
      headers: { Authorization: 'Bearer token', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: 'order_99',
        razorpay_payment_id: 'pay_99',
        razorpay_signature: '0'.repeat(64),
      }),
    });
    const body = await res.json() as any;

    expect(res.status).toBe(400);
    expect(body.error.code).toBe('INVALID_PAYMENT_SIGNATURE');
    expect(applySpy).not.toHaveBeenCalled();
  });

  it('rejects orders belonging to another user', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', TEST_KEY_ID);
    vi.stubEnv('RAZORPAY_KEY_SECRET', TEST_KEY_SECRET);
    vi.spyOn(CreditService, 'initWallet').mockResolvedValue({ credits: 25 });
    vi.spyOn(CreditService, 'getRazorpayOrderRecord').mockResolvedValue({
      razorpayOrderId: 'order_other_user',
      userId: '22222222-2222-4222-8222-222222222222',
      productId: 'krishna_credits_30',
      credits: 30,
      amountPaise: 2900,
      currency: 'INR',
      status: 'CREATED',
      razorpayPaymentId: null,
    });

    const sig = signPayment('order_other_user', 'pay_123');
    const res = await fetch(`${baseUrl}/billing/razorpay/verify-payment`, {
      method: 'POST',
      headers: { Authorization: 'Bearer token', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: 'order_other_user',
        razorpay_payment_id: 'pay_123',
        razorpay_signature: sig,
      }),
    });
    const body = await res.json() as any;
    expect(res.status).toBe(403);
    expect(body.error.code).toBe('RAZORPAY_ORDER_ACCOUNT_MISMATCH');
  });

  it('verifies signature + payment capture and credits wallet atomically', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', TEST_KEY_ID);
    vi.stubEnv('RAZORPAY_KEY_SECRET', TEST_KEY_SECRET);
    vi.spyOn(CreditService, 'initWallet').mockResolvedValue({ credits: 25 });
    vi.spyOn(CreditService, 'getRazorpayOrderRecord').mockResolvedValue({
      razorpayOrderId: 'order_100',
      userId: '11111111-1111-4111-8111-111111111111',
      productId: 'krishna_credits_90',
      credits: 90,
      amountPaise: 7900,
      currency: 'INR',
      status: 'CREATED',
      razorpayPaymentId: null,
    });
    mockRazorpayFetch(() => new Response(JSON.stringify({ id: 'pay_100', order_id: 'order_100', amount: 7900, currency: 'INR', status: 'captured' }), { status: 200 }));
    const applySpy = vi.spyOn(CreditService, 'applyRazorpayPayment').mockResolvedValue({
      credited: true,
      creditsAdded: 90,
      remainingCredits: 115,
      userId: '11111111-1111-4111-8111-111111111111',
    });

    const sig = signPayment('order_100', 'pay_100');
    const res = await fetch(`${baseUrl}/billing/razorpay/verify-payment`, {
      method: 'POST',
      headers: { Authorization: 'Bearer token', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: 'order_100',
        razorpay_payment_id: 'pay_100',
        razorpay_signature: sig,
      }),
    });
    const body = await res.json() as any;

    expect(res.status).toBe(200);
    expect(body.data).toEqual({ credits_added: 90, remaining_credits: 115, duplicate: false });
    expect(applySpy).toHaveBeenCalledWith({
      razorpayOrderId: 'order_100',
      razorpayPaymentId: 'pay_100',
      expectedUserId: '11111111-1111-4111-8111-111111111111',
    });
  });

  it('verifies and processes payment.captured webhook idempotently', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', TEST_KEY_ID);
    vi.stubEnv('RAZORPAY_KEY_SECRET', TEST_KEY_SECRET);
    vi.stubEnv('RAZORPAY_WEBHOOK_SECRET', TEST_WEBHOOK_SECRET);

    vi.spyOn(CreditService, 'getRazorpayOrderRecord').mockResolvedValue({
      razorpayOrderId: 'order_wh_1',
      userId: '11111111-1111-4111-8111-111111111111',
      productId: 'krishna_credits_30',
      credits: 30,
      amountPaise: 2900,
      currency: 'INR',
      status: 'CREATED',
      razorpayPaymentId: null,
    });
    mockRazorpayFetch(() => new Response(JSON.stringify({ id: 'pay_wh_1', order_id: 'order_wh_1', amount: 2900, currency: 'INR', status: 'captured' }), { status: 200 }));
    const applySpy = vi.spyOn(CreditService, 'applyRazorpayPayment').mockResolvedValue({
      credited: true,
      creditsAdded: 30,
      remainingCredits: 55,
      userId: '11111111-1111-4111-8111-111111111111',
    });

    const payload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: { id: 'pay_wh_1', order_id: 'order_wh_1', amount: 2900, currency: 'INR', status: 'captured' },
        },
      },
    });
    const sig = signWebhook(payload);

    const res = await fetch(`${baseUrl}/billing/razorpay/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': sig },
      body: payload,
    });
    const body = await res.json() as any;

    expect(res.status).toBe(200);
    expect(body).toEqual({ received: true });
    expect(applySpy).toHaveBeenCalledWith({
      razorpayOrderId: 'order_wh_1',
      razorpayPaymentId: 'pay_wh_1',
    });
  });
});
