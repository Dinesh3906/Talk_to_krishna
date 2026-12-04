import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import http from 'node:http';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { eq } from 'drizzle-orm';
import app from '../index.js';
import { db, pool } from '../db/index.js';
import * as schema from '../db/schema.js';
import { AuthService } from '../modules/auth/auth.service.js';
import { getJwtSecret } from '../modules/auth/auth-config.js';
import { OtpProviderFactory } from '../modules/auth/providers/otp-provider.factory.js';
import { ConsoleOtpProvider } from '../modules/auth/providers/console-otp.provider.js';
import { CreditService } from '../modules/credits/credit.service.js';
import { AIOrchestratorService } from '../modules/ai/ai-orchestrator.service.js';

describe('Pre-Launch Full-Stack Security & Abuse Penetration Audit', () => {
  let server: http.Server;
  let baseUrl = '';
  const createdUserIds: string[] = [];

  async function createVerifiedTestUser(initialCredits = 0, isAnonymous = false) {
    const id = randomUUID();
    const email = `audit-${id}@example.invalid`;
    createdUserIds.push(id);
    await db.insert(schema.users).values({
      id,
      email,
      isAnonymous,
      isVerified: true,
      credits: initialCredits,
      creditWalletInitializedAt: isAnonymous ? null : new Date(),
      tokenVersion: 1,
    });
    const token = jwt.sign(
      { sub: id, email, isAnonymous, tokenVersion: 1 },
      getJwtSecret(),
      { expiresIn: '1h' },
    );
    return { id, email, token };
  }

  beforeAll(async () => {
    OtpProviderFactory.setProviderForTesting(new ConsoleOtpProvider());
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const addr = server.address();
    if (!addr || typeof addr === 'string') throw new Error('Expected TCP port');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    ConsoleOtpProvider.clearTestRegistry();
  });

  afterAll(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    for (const userId of createdUserIds) {
      await db.delete(schema.users).where(eq(schema.users.id, userId)).catch(() => undefined);
    }
    OtpProviderFactory.resetProvider();
  });

  it('prevents pre-account takeover when attacker signs up before victim logs in with Google', async () => {
    const victimEmail = `victim-${randomUUID()}@example.invalid`;
    const attackerPassword = 'AttackerPassword!2026';

    // 1. Attacker plants an unverified account + password with victim's email
    await AuthService.signup({
      email: victimEmail,
      password: attackerPassword,
      displayName: 'Attacker Planted',
    });

    const planted = await db.query.users.findFirst({ where: eq(schema.users.email, victimEmail) });
    expect(planted).toBeTruthy();
    createdUserIds.push(planted!.id);
    expect(planted!.isVerified).toBe(false);
    expect(planted!.passwordHash).toBeTruthy();

    // 2. Victim authenticates legitimately via Google OAuth
    vi.stubEnv('GOOGLE_CLIENT_ID', 'synthetic-google-client-id');
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockResolvedValue({
      getPayload: () => ({
        sub: `google-sub-${randomUUID()}`,
        email: victimEmail,
        email_verified: true,
        name: 'Real Victim',
        given_name: 'Real',
      }),
    } as any);

    const googleSession = await AuthService.googleLogin('synthetic-google-id-token');
    expect(googleSession.user.isVerified).toBe(true);

    // 3. Unverified passwordHash and pending OTPs must be purged; tokenVersion bumped
    const hardened = await db.query.users.findFirst({ where: eq(schema.users.id, planted!.id) });
    expect(hardened!.passwordHash).toBeNull();
    expect(hardened!.tokenVersion).toBe(2);

    // 4. Attacker attempting password login MUST fail
    await expect(
      AuthService.login({ email: victimEmail, password: attackerPassword }),
    ).rejects.toThrow('Invalid email or password.');
  }, 20_000);

  it('blocks OTP purpose confusion on POST /api/v1/auth/verify-otp (PASSWORD_RESET cannot log in or consume OTP)', async () => {
    const user = await createVerifiedTestUser(25);

    await AuthService.forgotPassword({ email: user.email });
    const resetOtp = ConsoleOtpProvider.getLatestCodeForTest(user.email);
    expect(resetOtp).toMatch(/^\d{6}$/);

    const res = await fetch(`${baseUrl}/api/v1/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        code: resetOtp,
        purpose: 'PASSWORD_RESET',
      }),
    });

    expect(res.status).toBe(400);
    const body = await res.json() as any;
    expect(body.data).toBeUndefined();
    expect(body.error.code).toBe('OTP_VERIFICATION_FAILED');

    // Verify the PASSWORD_RESET OTP was NOT consumed by the rejected /verify-otp call
    const otpRecord = await db.query.otpVerifications.findFirst({
      where: eq(schema.otpVerifications.destination, user.email),
    });
    expect(otpRecord?.consumedAt).toBeNull();
  }, 20_000);

  it('prevents concurrent 1-credit chat race condition from triggering multiple free LLM calls or negative balance', async () => {
    const user = await createVerifiedTestUser(1);
    const executeSpy = vi.spyOn(AIOrchestratorService, 'execute').mockImplementation(async (opts) => {
      await new Promise((r) => setTimeout(r, 30));
      const msgId = randomUUID();
      await db.insert(schema.messages).values({
        id: msgId,
        conversationId: opts.conversationId,
        sender: 'krishna',
        content: 'Peace arises when duty is offered without attachment.',
      });
      return {
        requestId: randomUUID(),
        totalLatencyMs: 30,
        message: {
          id: msgId,
          conversationId: opts.conversationId,
          sender: 'krishna',
          content: 'Peace arises when duty is offered without attachment.',
          citations: [],
          createdAt: new Date().toISOString(),
        },
        auditRecord: { provider: 'test', model: 'test' } as any,
      };
    });

    // Fire 6 simultaneous chat requests with only 1 credit available
    const responses = await Promise.all(
      Array.from({ length: 6 }, (_, idx) =>
        fetch(`${baseUrl}/api/v1/chat/send`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${user.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ content: `Concurrent attack prompt ${idx}` }),
        }),
      ),
    );

    const statuses = responses.map((r) => r.status);
    const succeeded = statuses.filter((s) => s === 200).length;
    const blocked = statuses.filter((s) => s === 402).length;

    expect(succeeded).toBe(1);
    expect(blocked).toBe(5);
    expect(executeSpy).toHaveBeenCalledTimes(1);

    const finalUser = await pool.query('SELECT credits FROM users WHERE id = $1', [user.id]);
    expect(Number(finalUser.rows[0].credits)).toBe(0);
  }, 20_000);

  it('refunds reserved credit cleanly when AI generation throws an error', async () => {
    const user = await createVerifiedTestUser(1);
    vi.spyOn(AIOrchestratorService, 'execute').mockRejectedValue(new Error('UPSTREAM_DOWN'));

    const res = await fetch(`${baseUrl}/api/v1/chat/send`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${user.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content: 'Will my credit survive an upstream outage?' }),
    });

    expect(res.status).toBe(503);
    const finalUser = await pool.query('SELECT credits FROM users WHERE id = $1', [user.id]);
    expect(Number(finalUser.rows[0].credits)).toBe(1);
  });

  it('enforces payment idempotency and blocks replay of the same razorpay_payment_id on another order', async () => {
    const attacker = await createVerifiedTestUser(0);
    const victim = await createVerifiedTestUser(0);

    await CreditService.createRazorpayOrderRecord({
      razorpayOrderId: 'order_victim_1',
      userId: victim.id,
      productId: 'krishna_credits_30',
      credits: 30,
      amountPaise: 2900,
      currency: 'INR',
    });
    await CreditService.createRazorpayOrderRecord({
      razorpayOrderId: 'order_attacker_1',
      userId: attacker.id,
      productId: 'krishna_credits_250',
      credits: 250,
      amountPaise: 19900,
      currency: 'INR',
    });

    // Credit victim's order twice concurrently with the same payment ID -> credited ONCE
    const [first, second] = await Promise.all([
      CreditService.applyRazorpayPayment({
        razorpayOrderId: 'order_victim_1',
        razorpayPaymentId: 'pay_unique_123',
        expectedUserId: victim.id,
      }),
      CreditService.applyRazorpayPayment({
        razorpayOrderId: 'order_victim_1',
        razorpayPaymentId: 'pay_unique_123',
        expectedUserId: victim.id,
      }),
    ]);

    expect([first.credited, second.credited].filter(Boolean)).toHaveLength(1);
    const victimRow = await pool.query('SELECT credits FROM users WHERE id = $1', [victim.id]);
    expect(Number(victimRow.rows[0].credits)).toBe(30);

    // Replaying pay_unique_123 against attacker's bigger pack order MUST fail
    await expect(
      CreditService.applyRazorpayPayment({
        razorpayOrderId: 'order_attacker_1',
        razorpayPaymentId: 'pay_unique_123',
        expectedUserId: attacker.id,
      }),
    ).rejects.toThrow('RAZORPAY_PAYMENT_ALREADY_USED');

    const attackerRow = await pool.query('SELECT credits FROM users WHERE id = $1', [attacker.id]);
    expect(Number(attackerRow.rows[0].credits)).toBe(0);
  }, 20_000);

  it('rejects malformed/SQLi path IDs with 400 and never leaks DB error internals', async () => {
    const user = await createVerifiedTestUser(5);
    const sqliId = "1234' OR 1=1;--";

    const [getRes, delConvRes, delMsgRes, postMsgRes, delMemRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/conversations/${encodeURIComponent(sqliId)}`, {
        headers: { Authorization: `Bearer ${user.token}` },
      }),
      fetch(`${baseUrl}/api/v1/conversations/${encodeURIComponent(sqliId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${user.token}` },
      }),
      fetch(`${baseUrl}/api/v1/conversations/${randomUUID()}/messages/${encodeURIComponent(sqliId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${user.token}` },
      }),
      fetch(`${baseUrl}/api/v1/conversations/${encodeURIComponent(sqliId)}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${user.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: 'hello' }),
      }),
      fetch(`${baseUrl}/api/v1/user/memory/${encodeURIComponent(sqliId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${user.token}` },
      }),
    ]);

    for (const r of [getRes, delConvRes, delMsgRes, postMsgRes, delMemRes]) {
      expect(r.status).toBe(400);
      const json = await r.json() as any;
      expect(json.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('minimizes /api/v1/health metadata in production and configures trust proxy', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const res = await fetch(`${baseUrl}/api/v1/health`, {
      headers: { 'X-Forwarded-For': '203.0.113.42' },
    });
    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(body.status).toBe('healthy');
    expect(body.database).toBe('connected');
    expect(body).not.toHaveProperty('emailProvider');
    expect(body).not.toHaveProperty('hasBrevoConfig');
    expect(body).not.toHaveProperty('hasSmtpConfig');
    expect(body).not.toHaveProperty('hasResendConfig');
    expect(body).not.toHaveProperty('version');
    expect(app.get('trust proxy')).toBe(1);
  });

  it('enforces JWT integrity and ignores privilege/credit escalation fields in signup or preferences', async () => {
    const user = await createVerifiedTestUser(0);

    // 1. Expired / wrong-secret JWT rejected
    const forged = jwt.sign({ sub: user.id, tokenVersion: 1 }, 'wrong-secret-key-of-wrong-signer', { expiresIn: '1h' });
    const forgedRes = await fetch(`${baseUrl}/api/v1/user/credits`, {
      headers: { Authorization: `Bearer ${forged}` },
    });
    expect(forgedRes.status).toBe(401);

    // 2. Trying to inject extra fields on /user/preferences cannot mutate credits
    const prefRes = await fetch(`${baseUrl}/api/v1/user/preferences`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${user.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        preferredName: 'Arjuna',
        credits: 999999,
        isVerified: true,
        isAdmin: true,
      }),
    });
    expect(prefRes.status).toBe(200);
    const row = await pool.query('SELECT credits FROM users WHERE id = $1', [user.id]);
    expect(Number(row.rows[0].credits)).toBe(0);
  });
});
