import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ connect: vi.fn() }));
vi.mock('../../../db/index.js', () => ({ pool: { connect: mocks.connect } }));

import { CreditService } from '../credit.service.js';

function mockClient(wallet: Record<string, unknown>) {
  const query = vi.fn(async (text: string) => {
    if (text.startsWith('SELECT credits')) return { rows: [wallet], rowCount: 1 };
    if (text.startsWith('UPDATE users')) return { rows: [{ credits: Number(text.includes('credits = $2') ? 0 : 25) }], rowCount: 1 };
    return { rows: [], rowCount: 1 };
  });
  const client = { query, release: vi.fn() };
  mocks.connect.mockResolvedValue(client);
  return client;
}

describe('credit wallet welcome grant abuse protection', () => {
  beforeEach(() => mocks.connect.mockReset());

  it('does not issue free credits to anonymous accounts', async () => {
    const client = mockClient({ credits: 0, credit_wallet_initialized_at: null, is_anonymous: true, is_verified: true });

    const wallet = await CreditService.initWallet('anonymous-user');

    expect(wallet.credits).toBe(0);
    expect(client.query).toHaveBeenCalledWith(expect.stringContaining('credits = $2'), ['anonymous-user', 0]);
    expect(client.query.mock.calls.some(([query]) => String(query).includes('WELCOME_BONUS'))).toBe(false);
  });

  it('defers the one-time grant until a registered account is verified', async () => {
    const client = mockClient({ credits: 0, credit_wallet_initialized_at: null, is_anonymous: false, is_verified: false });

    const wallet = await CreditService.initWallet('unverified-user');

    expect(wallet.credits).toBe(0);
    expect(client.query).toHaveBeenCalledTimes(3);
    expect(client.query.mock.calls.some(([query]) => String(query).startsWith('UPDATE users'))).toBe(false);
  });

  it('issues the welcome grant once to a verified registered account', async () => {
    const client = mockClient({ credits: 0, credit_wallet_initialized_at: null, is_anonymous: false, is_verified: true });
    client.query.mockImplementation(async (text: string) => {
      if (text.startsWith('SELECT credits')) return { rows: [{ credits: 0, credit_wallet_initialized_at: null, is_anonymous: false, is_verified: true }], rowCount: 1 };
      if (text.startsWith('UPDATE users')) return { rows: [{ credits: 25 }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    });

    const wallet = await CreditService.initWallet('verified-user');

    expect(wallet.credits).toBe(25);
    expect(client.query.mock.calls.some(([query]) => String(query).includes('WELCOME_BONUS'))).toBe(true);
  });
});
