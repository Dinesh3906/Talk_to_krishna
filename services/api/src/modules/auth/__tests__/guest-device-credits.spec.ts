import { beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import http from 'node:http';
import { once } from 'node:events';

const mocks = vi.hoisted(() => ({ connect: vi.fn() }));
vi.mock('../../../db/index.js', () => ({
  db: { query: { users: { findFirst: vi.fn() }, userProfiles: { findFirst: vi.fn() } } },
  pool: { connect: mocks.connect },
}));

import { AuthService, GUEST_TRIAL_CREDITS } from '../auth.service.js';
import authRouter from '../auth.controller.js';

interface FakeDbState {
  guestDevices: Map<string, { device_id_hash: string; user_id: string | null; credits_granted: number }>;
  users: Map<string, {
    id: string;
    preferred_name: string | null;
    is_anonymous: boolean;
    is_verified: boolean;
    credits: number;
    credit_wallet_initialized_at: Date | null;
    token_version: number;
    created_at: Date;
    last_login_at: Date | null;
  }>;
  profiles: Map<string, {
    user_id: string;
    reflection_depth: string;
    mahabharata_density: string;
    theme_preference: string;
    enable_long_term_memory: boolean;
    preferred_language: string;
  }>;
  transactions: Array<{ user_id: string; amount: number; description: string; reference_id: string }>;
}

function createStatefulMockPool(state: FakeDbState) {
  let userCounter = 0;
  mocks.connect.mockImplementation(async () => ({
    release: vi.fn(),
    query: vi.fn(async (text: string, params: any[] = []) => {
      const sql = text.trim();
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
        return { rows: [], rowCount: 0 };
      }
      if (sql.startsWith('INSERT INTO guest_devices')) {
        const [hash, granted] = params;
        if (state.guestDevices.has(hash)) {
          return { rows: [], rowCount: 0 };
        }
        state.guestDevices.set(hash, { device_id_hash: hash, user_id: null, credits_granted: Number(granted) });
        return { rows: [{ device_id_hash: hash }], rowCount: 1 };
      }
      if (sql.startsWith('SELECT user_id FROM guest_devices')) {
        const row = state.guestDevices.get(params[0]);
        return row ? { rows: [{ user_id: row.user_id }], rowCount: 1 } : { rows: [], rowCount: 0 };
      }
      if (sql.startsWith('SELECT id, preferred_name, is_anonymous')) {
        const user = state.users.get(params[0]);
        return user ? { rows: [user], rowCount: 1 } : { rows: [], rowCount: 0 };
      }
      if (sql.startsWith('UPDATE users')) {
        const [id, preferredName] = params;
        const user = state.users.get(id)!;
        user.preferred_name = preferredName ?? user.preferred_name;
        user.last_login_at = new Date();
        return { rows: [user], rowCount: 1 };
      }
      if (sql.startsWith('SELECT user_id, reflection_depth')) {
        const prof = state.profiles.get(params[0]);
        return prof ? { rows: [prof], rowCount: 1 } : { rows: [], rowCount: 0 };
      }
      if (sql.startsWith('INSERT INTO users')) {
        userCounter += 1;
        const id = `00000000-0000-4000-8000-00000000000${userCounter}`;
        const user = {
          id,
          preferred_name: params[0] ?? null,
          is_anonymous: true,
          is_verified: true,
          credits: Number(params[1]),
          credit_wallet_initialized_at: new Date(),
          token_version: 1,
          created_at: new Date(),
          last_login_at: new Date(),
        };
        state.users.set(id, user);
        return { rows: [user], rowCount: 1 };
      }
      if (sql.startsWith('INSERT INTO user_profiles')) {
        const prof = {
          user_id: params[0],
          reflection_depth: 'balanced',
          mahabharata_density: 'contextual',
          theme_preference: 'dark',
          enable_long_term_memory: false,
          preferred_language: 'en',
        };
        state.profiles.set(params[0], prof);
        return { rows: [prof], rowCount: 1 };
      }
      if (sql.startsWith('INSERT INTO credit_transactions')) {
        state.transactions.push({
          user_id: params[0],
          amount: Number(params[1]),
          description: 'Guest Trial Credits',
          reference_id: 'guest_welcome',
        });
        return { rows: [], rowCount: 1 };
      }
      if (sql.startsWith('UPDATE guest_devices')) {
        const [userId, hash] = params;
        const row = state.guestDevices.get(hash)!;
        row.user_id = userId;
        return { rows: [], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    }),
  }));
}

describe('one-device-one-guest 10-credit policy', () => {
  let state: FakeDbState;

  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', 'test-jwt-secret-for-guest-device-credits');
    mocks.connect.mockReset();
    state = {
      guestDevices: new Map(),
      users: new Map(),
      profiles: new Map(),
      transactions: [],
    };
    createStatefulMockPool(state);
  });

  it('grants exactly 10 credits once to a new device guest account', async () => {
    const session = await AuthService.createAnonymousSession({ deviceId: 'android-device-abc-1234' });

    expect(GUEST_TRIAL_CREDITS).toBe(10);
    expect(session.user.isAnonymous).toBe(true);
    expect(state.users.size).toBe(1);
    const guestUser = state.users.get(session.user.id)!;
    expect(guestUser.credits).toBe(10);
    expect(state.transactions).toEqual([
      {
        user_id: session.user.id,
        amount: 10,
        description: 'Guest Trial Credits',
        reference_id: 'guest_welcome',
      },
    ]);
  });

  it('reuses the same guest account without refilling credits on subsequent guest logins from the same device', async () => {
    const first = await AuthService.createAnonymousSession({ deviceId: 'android-device-abc-1234' });
    const guestUser = state.users.get(first.user.id)!;
    guestUser.credits = 3;

    const second = await AuthService.createAnonymousSession({ deviceId: 'android-device-abc-1234', preferredName: 'Arjuna' });

    expect(second.user.id).toBe(first.user.id);
    expect(state.users.size).toBe(1);
    expect(state.users.get(first.user.id)!.credits).toBe(3);
    expect(state.transactions).toHaveLength(1);
  });

  it('rejects guest sign-in with GUEST_CREDITS_EXHAUSTED once the 10 guest credits are over', async () => {
    const first = await AuthService.createAnonymousSession({ deviceId: 'android-device-abc-1234' });
    state.users.get(first.user.id)!.credits = 0;

    await expect(
      AuthService.createAnonymousSession({ deviceId: 'android-device-abc-1234' }),
    ).rejects.toThrow('GUEST_CREDITS_EXHAUSTED');
    expect(state.users.size).toBe(1);
  });

  it('blocks creating a second guest account on a device whose guest account was deleted', async () => {
    const first = await AuthService.createAnonymousSession({ deviceId: 'android-device-abc-1234' });
    state.users.delete(first.user.id);
    for (const row of state.guestDevices.values()) {
      if (row.user_id === first.user.id) row.user_id = null;
    }

    await expect(
      AuthService.createAnonymousSession({ deviceId: 'android-device-abc-1234' }),
    ).rejects.toThrow('GUEST_ACCOUNT_LIMIT_REACHED');
    expect(state.users.size).toBe(0);
  });

  it('returns 400 without deviceId and 403 when guest credits are exhausted on POST /anonymous', async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/v1/auth', authRouter);
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const addr = server.address() as any;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const missingRes = await fetch(`${baseUrl}/api/v1/auth/anonymous`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(missingRes.status).toBe(400);

      const firstRes = await fetch(`${baseUrl}/api/v1/auth/anonymous`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: 'moto-g64-device-id' }),
      });
      expect(firstRes.status).toBe(200);
      const firstBody = await firstRes.json() as any;
      state.users.get(firstBody.data.user.id)!.credits = 0;

      const exhaustedRes = await fetch(`${baseUrl}/api/v1/auth/anonymous`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: 'moto-g64-device-id' }),
      });
      expect(exhaustedRes.status).toBe(403);
      const exhaustedBody = await exhaustedRes.json() as any;
      expect(exhaustedBody.error.code).toBe('GUEST_CREDITS_EXHAUSTED');
      expect(exhaustedBody.error.message).toMatch(/Sign Up or Sign In/i);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
