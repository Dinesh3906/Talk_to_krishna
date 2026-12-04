import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ findUser: vi.fn() }));
vi.mock('../../../db/index.js', () => ({ db: { query: { users: { findFirst: mocks.findUser } } } }));

import { AuthService } from '../auth.service.js';

const secret = 'unit-test-jwt-secret-that-is-long-enough-to-use-safely';
const userId = '11111111-1111-4111-8111-111111111111';

describe('access token lifetime enforcement', () => {
  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', secret);
    mocks.findUser.mockReset();
    mocks.findUser.mockResolvedValue({
      id: userId,
      email: 'user@example.invalid',
      isAnonymous: false,
      isVerified: true,
      tokenVersion: 1,
      createdAt: new Date('2025-01-01T00:00:00Z'),
      lastLoginAt: new Date('2026-01-01T00:00:00Z'),
    });
  });

  it('accepts a currently valid token', async () => {
    const token = jwt.sign({ sub: userId, tokenVersion: 1, isAnonymous: false }, secret, { expiresIn: '30d' });
    await expect(AuthService.verifyToken(token)).resolves.toMatchObject({ id: userId });
  });

  it('rejects expired tokens instead of ignoring their exp claim', async () => {
    const token = jwt.sign({ sub: userId, tokenVersion: 1, isAnonymous: false }, secret, { expiresIn: -1 });
    await expect(AuthService.verifyToken(token)).rejects.toThrow('Authentication token invalid or expired.');
    expect(mocks.findUser).not.toHaveBeenCalled();
  });

  it('rejects old long-lived tokens minted before the lifetime cap', async () => {
    const issuedAt = Math.floor(Date.now() / 1000) - 31 * 24 * 60 * 60;
    const token = jwt.sign(
      { sub: userId, tokenVersion: 1, isAnonymous: false, iat: issuedAt },
      secret,
      { expiresIn: '10y' },
    );
    await expect(AuthService.verifyToken(token)).rejects.toThrow('Authentication token invalid or expired.');
    expect(mocks.findUser).not.toHaveBeenCalled();
  });

  it('rejects tokens without a session version', async () => {
    const token = jwt.sign({ sub: userId, isAnonymous: false }, secret, { expiresIn: '30d' });
    await expect(AuthService.verifyToken(token)).rejects.toThrow('Authentication token invalid or expired.');
    expect(mocks.findUser).not.toHaveBeenCalled();
  });

  it('rejects tokens from a revoked session version', async () => {
    const token = jwt.sign({ sub: userId, tokenVersion: 0, isAnonymous: false }, secret, { expiresIn: '30d' });
    await expect(AuthService.verifyToken(token)).rejects.toThrow('Authentication token invalid or expired.');
    expect(mocks.findUser).not.toHaveBeenCalled();
  });
});
