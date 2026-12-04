import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ findUser: vi.fn() }));
vi.mock('../../../db/index.js', () => ({
  db: { query: { users: { findFirst: mocks.findUser } } },
}));

import { AuthService } from '../auth.service.js';
import { OtpService } from '../otp.service.js';

const signupDto = {
  email: 'person@example.invalid',
  password: 'correct horse battery staple',
  displayName: 'Person',
};

describe('registration security', () => {
  beforeEach(() => {
    mocks.findUser.mockReset();
    vi.restoreAllMocks();
  });

  it('routes the legacy registration method through email verification', async () => {
    const signup = vi.spyOn(AuthService, 'signup').mockResolvedValue({
      message: 'A verification code has been sent.',
      email: signupDto.email,
      isVerified: false,
    });

    const result = await AuthService.register(signupDto);

    expect(signup).toHaveBeenCalledWith(signupDto);
    expect(result.isVerified).toBe(false);
  });

  it('does not attach a password to an existing Google account during signup', async () => {
    mocks.findUser.mockResolvedValue({
      id: 'user-1',
      email: signupDto.email,
      isVerified: true,
      passwordHash: null,
      displayName: 'Person',
    });

    await expect(AuthService.signup(signupDto)).rejects.toThrow(/Sign in with Google/);
  });

  it('does not replace credentials on an unverified account when signup is retried', async () => {
    mocks.findUser.mockResolvedValue({
      id: 'user-1',
      email: signupDto.email,
      isVerified: false,
      passwordHash: 'existing-hash',
      displayName: 'Person',
      preferredName: null,
    });
    const sendOtp = vi.spyOn(OtpService, 'createAndSendOtp').mockResolvedValue(undefined);

    const result = await AuthService.signup(signupDto);

    expect(result.isVerified).toBe(false);
    expect(sendOtp).toHaveBeenCalledOnce();
  });
});
