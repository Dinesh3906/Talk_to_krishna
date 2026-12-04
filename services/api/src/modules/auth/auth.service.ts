import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { eq, and, isNull, or, sql } from 'drizzle-orm';
import { OAuth2Client } from 'google-auth-library';
import { db, pool } from '../../db/index.js';
import { users, userProfiles, otpVerifications } from '../../db/schema.js';
import {
  RegisterDto,
  SignupDto,
  LoginDto,
  AnonymousAuthDto,
  VerifyOtpDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ResendOtpDto,
  AuthSession,
  AuthTokenPayload,
  User,
  UserPreferences,
} from '@talk-to-krisna/shared';
import { OtpService } from './otp.service.js';
import { getJwtSecret } from './auth-config.js';

const JWT_EXPIRES_IN_SECONDS = 30 * 24 * 60 * 60; // 30-day maximum session lifetime
const BCRYPT_SALT_ROUNDS = 10; // OWASP compliant, 4x faster than 12 on CPU
export const GUEST_TRIAL_CREDITS = 10;

function hashGuestDeviceId(deviceId: string): string {
  return crypto.createHash('sha256').update(`guest-device:${deviceId.trim()}`).digest('hex');
}

const googleOAuthClient = new OAuth2Client();
// Pre-warm Google OAuth federated certificates asynchronously to eliminate first-request latency
void googleOAuthClient.getFederatedSignonCertsAsync().catch(() => {});

export class AuthService {
  /**
   * Generates a securely signed JWT for an authenticated database user, embedding tokenVersion
   */
  private static generateToken(
    userId: string,
    email?: string,
    isAnonymous: boolean = false,
    tokenVersion: number = 1
  ): string {
    const payload: AuthTokenPayload = {
      sub: userId,
      email,
      isAnonymous,
      tokenVersion,
    };
    return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN_SECONDS });
  }

  /**
   * Initiates production signup: creates unverified user and dispatches cryptographic verification OTP
   */
  public static async signup(dto: SignupDto): Promise<{ message: string; email: string; isVerified: boolean }> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    // 1. Run user lookup and bcrypt hashing concurrently to eliminate CPU serialization
    const [existingUser, passwordHash] = await Promise.all([
      db.query.users.findFirst({
        where: eq(users.email, normalizedEmail),
      }),
      bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS),
    ]);

    if (existingUser) {
      if (existingUser.isVerified) {
        if (!existingUser.passwordHash) {
          throw new Error('An account with this email already exists. Sign in with Google or use password reset to set a password.');
        }
        throw new Error('An account with this email address already exists. Please tap Sign In or use Forgot Password to reset it.');
      }

      // Never replace credentials on an unverified account. The account owner can
      // verify the existing signup or use the OTP protected password reset flow.
      await OtpService.createAndSendOtp(
        normalizedEmail,
        'SIGNUP_VERIFICATION',
        existingUser.id,
        existingUser.preferredName || undefined
      );

      return {
        message: 'A verification code has been sent to your email. Please verify your account.',
        email: normalizedEmail,
        isVerified: false,
      };
    }

    const preferredName = dto.preferredName?.trim() || null;
    const displayName = dto.displayName?.trim() || normalizedEmail.split('@')[0];

    // 2. Insert new user record
    const [createdUser] = await db
      .insert(users)
      .values({
        email: normalizedEmail,
        passwordHash,
        displayName,
        preferredName,
        isAnonymous: false,
        isVerified: false,
        tokenVersion: 1,
      })
      .returning();

    // 3. Parallelize default profile creation & OTP record generation
    const [, { plaintextCode }] = await Promise.all([
      db.insert(userProfiles).values({
        userId: createdUser.id,
        reflectionDepth: 'balanced',
        mahabharataDensity: 'contextual',
        themePreference: 'dark',
        enableLongTermMemory: false,
        preferredLanguage: 'en',
      }),
      OtpService.createOtpRecord(normalizedEmail, 'SIGNUP_VERIFICATION', createdUser.id, false),
    ]);

    // 4. Deliver OTP and ensure delivery succeeds before informing user
    try {
      await OtpService.deliverOtp(normalizedEmail, 'SIGNUP_VERIFICATION', plaintextCode, preferredName || undefined);
    } catch (err: any) {
      console.error('[AuthService] Background OTP delivery failed on signup.', {
        operation: 'send_otp',
        purpose: 'SIGNUP_VERIFICATION',
        error: err?.message,
      });

      await db
        .update(otpVerifications)
        .set({ consumedAt: new Date() })
        .where(
          and(
            eq(otpVerifications.destination, normalizedEmail),
            eq(otpVerifications.purpose, 'SIGNUP_VERIFICATION'),
            isNull(otpVerifications.consumedAt)
          )
        );

      throw new Error('We could not send the verification email. Please check your email address or try again later.');
    }

    return {
      message: 'A verification code has been sent to your email. Please verify your account.',
      email: normalizedEmail,
      isVerified: false,
    };
  }

  /**
   * Verifies OTP and activates account into a verified state
   */
  public static async verifySignupOtp(dto: VerifyOtpDto): Promise<AuthSession> {
    if (dto.purpose !== 'SIGNUP_VERIFICATION' && dto.purpose !== 'LOGIN_VERIFICATION') {
      throw new Error('INVALID_OTP_PURPOSE: Verification code cannot be used for this action.');
    }

    const normalizedEmail = dto.email.trim().toLowerCase();

    // Verify and consume OTP atomically
    const { userId: otpUserId } = await OtpService.verifyAndConsumeOtp(normalizedEmail, dto.purpose, dto.code);

    // Update user to verified and fetch profile concurrently
    const [updatedUsers, profileRecord] = await Promise.all([
      db
        .update(users)
        .set({
          isVerified: true,
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.email, normalizedEmail))
        .returning(),
      db.query.userProfiles.findFirst({
        where: otpUserId ? eq(userProfiles.userId, otpUserId) : undefined,
      }),
    ]);

    const updatedUser = updatedUsers[0];
    if (!updatedUser) {
      throw new Error('User record not found.');
    }

    let activeProfile = profileRecord;
    if (!activeProfile) {
      activeProfile = await db.query.userProfiles.findFirst({
        where: eq(userProfiles.userId, updatedUser.id),
      });
    }

    if (!activeProfile) {
      const [newProfile] = await db
        .insert(userProfiles)
        .values({
          userId: updatedUser.id,
          reflectionDepth: 'balanced',
          mahabharataDensity: 'contextual',
          themePreference: 'dark',
          enableLongTermMemory: false,
          preferredLanguage: 'en',
        })
        .returning();
      activeProfile = newProfile;
    }

    const token = this.generateToken(
      updatedUser.id,
      updatedUser.email || undefined,
      false,
      updatedUser.tokenVersion
    );

    return {
      user: {
        id: updatedUser.id,
        email: updatedUser.email || undefined,
        phone: updatedUser.phone || undefined,
        displayName: updatedUser.displayName || undefined,
        preferredName: updatedUser.preferredName || undefined,
        avatarUrl: updatedUser.avatarUrl || undefined,
        isAnonymous: false,
        isVerified: true,
        createdAt: updatedUser.createdAt.toISOString(),
        lastLoginAt: updatedUser.lastLoginAt?.toISOString(),
      },
      profile: {
        userId: activeProfile.userId,
        reflectionDepth: activeProfile.reflectionDepth as any,
        mahabharataDensity: activeProfile.mahabharataDensity as any,
        themePreference: activeProfile.themePreference as any,
        enableLongTermMemory: activeProfile.enableLongTermMemory,
        preferredLanguage: activeProfile.preferredLanguage,
      },
      token,
      expiresIn: JWT_EXPIRES_IN_SECONDS,
    };
  }

  /**
   * Backward-compatible register (delegates to fast signup or creates immediately in test mode)
   */
  public static async register(dto: RegisterDto): Promise<{ message: string; email: string; isVerified: boolean }> {
    // Legacy callers must pass through the same email verification flow as signup.
    return this.signup(dto);
  }

  /**
   * Authenticates an existing email user with a single joined DB query and non-blocking background metadata updates
   */
  public static async login(dto: LoginDto): Promise<AuthSession> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    // 1. Single round trip: Join user and profile in ONE database query
    const rows = await db
      .select({
        user: users,
        profile: userProfiles,
      })
      .from(users)
      .leftJoin(userProfiles, eq(userProfiles.userId, users.id))
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    const match = rows[0];
    if (!match || !match.user || !match.user.passwordHash) {
      throw new Error('Invalid email or password.');
    }

    const userRecord = match.user;
    const passwordHash = match.user.passwordHash;
    const passwordMatch = await bcrypt.compare(dto.password, passwordHash);
    if (!passwordMatch) {
      throw new Error('Invalid email or password.');
    }

    if (!userRecord.isVerified) {
      // Re-issue verification OTP automatically in background
      OtpService.createAndSendOtp(
        normalizedEmail,
        'SIGNUP_VERIFICATION',
        userRecord.id,
        userRecord.preferredName || undefined
      ).catch(() => console.warn('[AuthService] Re-issuing OTP for unverified user failed.', { operation: 'send_otp', purpose: 'SIGNUP_VERIFICATION' }));

      throw new Error('ACCOUNT_NOT_VERIFIED: Your account is not verified. A verification code has been sent to your email.');
    }

    // 2. Non-blocking update of lastLoginAt (does not delay client response)
    void db
      .update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.id, userRecord.id))
      .catch(() => console.error('[AuthService] Non-critical lastLoginAt update failed.'));

    const profileRecord = match.profile;

    const token = this.generateToken(
      userRecord.id,
      userRecord.email || undefined,
      userRecord.isAnonymous,
      userRecord.tokenVersion
    );

    return {
      user: {
        id: userRecord.id,
        email: userRecord.email || undefined,
        phone: userRecord.phone || undefined,
        displayName: userRecord.displayName || undefined,
        preferredName: userRecord.preferredName || undefined,
        avatarUrl: userRecord.avatarUrl || undefined,
        isAnonymous: userRecord.isAnonymous,
        isVerified: userRecord.isVerified,
        createdAt: userRecord.createdAt.toISOString(),
        lastLoginAt: new Date().toISOString(),
      },
      profile: profileRecord
        ? {
            userId: profileRecord.userId,
            reflectionDepth: profileRecord.reflectionDepth as any,
            mahabharataDensity: profileRecord.mahabharataDensity as any,
            themePreference: profileRecord.themePreference as any,
            enableLongTermMemory: profileRecord.enableLongTermMemory,
            preferredLanguage: profileRecord.preferredLanguage,
          }
        : undefined,
      token,
      expiresIn: JWT_EXPIRES_IN_SECONDS,
    };
  }

  /**
   * Dispatches a PASSWORD_RESET OTP while minimizing account enumeration
   */
  public static async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const userRecord = await db.query.users.findFirst({
      where: eq(users.email, normalizedEmail),
    });

    if (userRecord && userRecord.isVerified) {
      try {
        await OtpService.createAndSendOtp(
          normalizedEmail,
          'PASSWORD_RESET',
          userRecord.id,
          userRecord.preferredName || undefined
        );
      } catch (err: any) {
        // If cooldown error, throw it so user knows to wait
        if (err?.message?.includes('Please wait')) {
          throw err;
        }
        console.error('[AuthService] Forgot password delivery failed.', { error: err?.message });
        throw new Error('We could not send the reset verification code. Please try again later.');
      }
    }

    // Always return safe generic response to prevent account enumeration
    return {
      message: 'If an account exists for this email, a verification code has been sent.',
    };
  }

  /**
   * Verifies OTP, updates password, and revokes all previously issued tokens via tokenVersion increment
   */
  public static async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    // 1. Verify and consume OTP
    await OtpService.verifyAndConsumeOtp(normalizedEmail, 'PASSWORD_RESET', dto.code);

    const userRecord = await db.query.users.findFirst({
      where: eq(users.email, normalizedEmail),
    });

    if (!userRecord) {
      throw new Error('User record not found.');
    }

    const newPasswordHash = await bcrypt.hash(dto.newPassword, BCRYPT_SALT_ROUNDS);
    const nextTokenVersion = (userRecord.tokenVersion || 1) + 1;

    // 2. Atomic password change and token revocation
    await db
      .update(users)
      .set({
        passwordHash: newPasswordHash,
        tokenVersion: nextTokenVersion,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userRecord.id));

    return {
      message: 'Password has been reset successfully. Please sign in with your new password.',
    };
  }

  /**
   * Resends an OTP for signup or password reset with cooldown rate limiting
   */
  public static async resendOtp(dto: ResendOtpDto): Promise<{ message: string }> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const userRecord = await db.query.users.findFirst({
      where: eq(users.email, normalizedEmail),
    });

    try {
      await OtpService.createAndSendOtp(
        normalizedEmail,
        dto.purpose,
        userRecord?.id,
        userRecord?.preferredName || undefined
      );
    } catch (err: any) {
      if (err?.message?.includes('Please wait')) {
        throw err;
      }
      console.error('[AuthService] Resend OTP delivery failed.', { error: err?.message });
      throw new Error('We could not send the verification code. Please try again later.');
    }

    return {
      message: 'A new verification code has been sent.',
    };
  }

  /**
   * Authenticates or registers a user using a verified Google ID Token
   */
  public static async googleLogin(idToken: string): Promise<AuthSession> {
    const configuredClientId = process.env.GOOGLE_CLIENT_ID;
    const additionalClientIds = (process.env.GOOGLE_CLIENT_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const audiences = [configuredClientId, ...additionalClientIds].filter(Boolean) as string[];

    if (audiences.length === 0) {
      throw new Error('Google authentication is not configured for this API.');
    }

    let payload: any;
    try {
      const ticket = await googleOAuthClient.verifyIdToken({
        idToken,
        audience: audiences,
      });
      payload = ticket.getPayload();
    } catch {
      throw new Error('Google authentication failed. Please try again.');
    }

    if (!payload || !payload.sub) {
      throw new Error('Malformed Google token payload: missing subject identifier.');
    }

    if (!payload.email) {
      throw new Error('Google token does not contain an email address.');
    }

    if (payload.email_verified !== true) {
      throw new Error('Google account email is not verified.');
    }

    const email = payload.email.toLowerCase();
    const googleId = payload.sub;
    const avatarUrl = (payload.picture as string) || null;
    const displayName = (payload.name as string) || (payload.given_name as string) || email.split('@')[0];
    const preferredName = (payload.given_name as string) || displayName.split(' ')[0];

    // 1. Single unified query to check either Google ID or matching email
    let userRecord = await db.query.users.findFirst({
      where: or(eq(users.googleId, googleId), eq(users.email, email)),
    });

    let profileRecord: any = null;

    if (userRecord) {
      const existingUser = userRecord;
      // Never retain an unverified attacker-planted passwordHash when the real owner
      // verifies their email ownership via Google Sign-In, and invalidate prior sessions.
      const wasUnverified = !existingUser.isVerified;
      const updateSet = {
        googleId: existingUser.googleId || googleId,
        avatarUrl: existingUser.avatarUrl || avatarUrl,
        isVerified: true,
        lastLoginAt: new Date(),
        updatedAt: new Date(),
        ...(wasUnverified
          ? {
              passwordHash: null,
              tokenVersion: (existingUser.tokenVersion ?? 1) + 1,
            }
          : {}),
      };

      const [[updatedUser], existingProfile] = await Promise.all([
        db
          .update(users)
          .set(updateSet)
          .where(eq(users.id, existingUser.id))
          .returning(),
        db.query.userProfiles.findFirst({
          where: eq(userProfiles.userId, existingUser.id),
        }),
        wasUnverified
          ? db
              .update(otpVerifications)
              .set({ consumedAt: new Date() })
              .where(and(eq(otpVerifications.destination, email), isNull(otpVerifications.consumedAt)))
          : Promise.resolve(),
      ]);

      userRecord = updatedUser || existingUser;
      profileRecord = existingProfile;
    } else {
      // 2. New user: insert user and default profile
      const [createdUser] = await db
        .insert(users)
        .values({
          email,
          googleId,
          avatarUrl,
          displayName,
          preferredName,
          isAnonymous: false,
          isVerified: true,
          tokenVersion: 1,
          lastLoginAt: new Date(),
        })
        .returning();

      userRecord = createdUser;

      const [createdProfile] = await db
        .insert(userProfiles)
        .values({
          userId: createdUser.id,
          reflectionDepth: 'balanced',
          mahabharataDensity: 'contextual',
          themePreference: 'dark',
          enableLongTermMemory: false,
          preferredLanguage: 'en',
        })
        .returning();

      profileRecord = createdProfile;
    }

    const token = this.generateToken(
      userRecord.id,
      userRecord.email || undefined,
      false,
      userRecord.tokenVersion
    );

    return {
      user: {
        id: userRecord.id,
        email: userRecord.email || undefined,
        phone: userRecord.phone || undefined,
        displayName: userRecord.displayName || undefined,
        preferredName: userRecord.preferredName || undefined,
        avatarUrl: userRecord.avatarUrl || undefined,
        isAnonymous: false,
        isVerified: true,
        createdAt: userRecord.createdAt.toISOString(),
        lastLoginAt: userRecord.lastLoginAt?.toISOString(),
      },
      profile: profileRecord
        ? {
            userId: profileRecord.userId,
            reflectionDepth: profileRecord.reflectionDepth as any,
            mahabharataDensity: profileRecord.mahabharataDensity as any,
            themePreference: profileRecord.themePreference as any,
            enableLongTermMemory: profileRecord.enableLongTermMemory,
            preferredLanguage: profileRecord.preferredLanguage,
          }
        : undefined,
      token,
      expiresIn: JWT_EXPIRES_IN_SECONDS,
    };
  }

  /**
   * Creates or resumes the single device-bound guest account with a one-time 10-credit trial.
   * One device can only ever receive 1 guest account and 10 trial credits (never refilled).
   */
  public static async createAnonymousSession(dto: AnonymousAuthDto): Promise<AuthSession> {
    const preferredName = dto.preferredName?.trim() || null;
    const deviceIdHash = hashGuestDeviceId(dto.deviceId);
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const insertedDevice = await client.query(
        `INSERT INTO guest_devices (device_id_hash, user_id, credits_granted)
         VALUES ($1, NULL, $2)
         ON CONFLICT (device_id_hash) DO NOTHING
         RETURNING device_id_hash`,
        [deviceIdHash, GUEST_TRIAL_CREDITS],
      );

      if (!insertedDevice.rowCount) {
        const deviceRow = await client.query(
          'SELECT user_id FROM guest_devices WHERE device_id_hash = $1 FOR UPDATE',
          [deviceIdHash],
        );
        const existingUserId = deviceRow.rows[0]?.user_id as string | null | undefined;
        if (!existingUserId) {
          throw new Error('GUEST_ACCOUNT_LIMIT_REACHED');
        }

        const existingUserRes = await client.query(
          `SELECT id, preferred_name, is_anonymous, is_verified, credits, token_version, created_at, last_login_at
           FROM users
           WHERE id = $1
           FOR UPDATE`,
          [existingUserId],
        );
        const existingUser = existingUserRes.rows[0];
        if (!existingUser) {
          throw new Error('GUEST_ACCOUNT_LIMIT_REACHED');
        }
        if (Number(existingUser.credits) <= 0) {
          throw new Error('GUEST_CREDITS_EXHAUSTED');
        }

        const updatedUserRes = await client.query(
          `UPDATE users
           SET preferred_name = COALESCE($2, preferred_name),
               last_login_at = NOW(),
               updated_at = NOW()
           WHERE id = $1
           RETURNING id, preferred_name, is_anonymous, is_verified, credits, token_version, created_at, last_login_at`,
          [existingUserId, preferredName],
        );
        const guestUser = updatedUserRes.rows[0];

        let profileRes = await client.query(
          `SELECT user_id, reflection_depth, mahabharata_density, theme_preference, enable_long_term_memory, preferred_language
           FROM user_profiles
           WHERE user_id = $1`,
          [existingUserId],
        );
        if (!profileRes.rowCount) {
          profileRes = await client.query(
            `INSERT INTO user_profiles (user_id, reflection_depth, mahabharata_density, theme_preference, enable_long_term_memory, preferred_language)
             VALUES ($1, 'balanced', 'contextual', 'dark', false, 'en')
             RETURNING user_id, reflection_depth, mahabharata_density, theme_preference, enable_long_term_memory, preferred_language`,
            [existingUserId],
          );
        }

        await client.query('COMMIT');
        const profile = profileRes.rows[0];
        const token = this.generateToken(guestUser.id, undefined, true, Number(guestUser.token_version || 1));

        return {
          user: {
            id: guestUser.id,
            preferredName: guestUser.preferred_name || undefined,
            isAnonymous: true,
            isVerified: true,
            createdAt: new Date(guestUser.created_at).toISOString(),
            lastLoginAt: guestUser.last_login_at ? new Date(guestUser.last_login_at).toISOString() : undefined,
          },
          profile: {
            userId: profile.user_id,
            reflectionDepth: profile.reflection_depth as any,
            mahabharataDensity: profile.mahabharata_density as any,
            themePreference: profile.theme_preference as any,
            enableLongTermMemory: Boolean(profile.enable_long_term_memory),
            preferredLanguage: profile.preferred_language,
          },
          token,
          expiresIn: JWT_EXPIRES_IN_SECONDS,
        };
      }

      const createdUserRes = await client.query(
        `INSERT INTO users (preferred_name, is_anonymous, is_verified, credits, credit_wallet_initialized_at, token_version, last_login_at)
         VALUES ($1, true, true, $2, NOW(), 1, NOW())
         RETURNING id, preferred_name, is_anonymous, is_verified, credits, token_version, created_at, last_login_at`,
        [preferredName, GUEST_TRIAL_CREDITS],
      );
      const anonymousUser = createdUserRes.rows[0];

      const createdProfileRes = await client.query(
        `INSERT INTO user_profiles (user_id, reflection_depth, mahabharata_density, theme_preference, enable_long_term_memory, preferred_language)
         VALUES ($1, 'balanced', 'contextual', 'dark', false, 'en')
         RETURNING user_id, reflection_depth, mahabharata_density, theme_preference, enable_long_term_memory, preferred_language`,
        [anonymousUser.id],
      );

      await client.query(
        `INSERT INTO credit_transactions (user_id, amount, transaction_type, description, reference_id, balance_after)
         VALUES ($1, $2, 'WELCOME_BONUS', 'Guest Trial Credits', 'guest_welcome', $2)
         ON CONFLICT (user_id, transaction_type, reference_id) WHERE reference_id IS NOT NULL DO NOTHING`,
        [anonymousUser.id, GUEST_TRIAL_CREDITS],
      );

      await client.query(
        `UPDATE guest_devices
         SET user_id = $1, updated_at = NOW()
         WHERE device_id_hash = $2`,
        [anonymousUser.id, deviceIdHash],
      );

      await client.query('COMMIT');
      const createdProfile = createdProfileRes.rows[0];
      const token = this.generateToken(anonymousUser.id, undefined, true, 1);

      return {
        user: {
          id: anonymousUser.id,
          preferredName: anonymousUser.preferred_name || undefined,
          isAnonymous: true,
          isVerified: true,
          createdAt: new Date(anonymousUser.created_at).toISOString(),
          lastLoginAt: anonymousUser.last_login_at ? new Date(anonymousUser.last_login_at).toISOString() : undefined,
        },
        profile: {
          userId: createdProfile.user_id,
          reflectionDepth: createdProfile.reflection_depth as any,
          mahabharataDensity: createdProfile.mahabharata_density as any,
          themePreference: createdProfile.theme_preference as any,
          enableLongTermMemory: Boolean(createdProfile.enable_long_term_memory),
          preferredLanguage: createdProfile.preferred_language,
        },
        token,
        expiresIn: JWT_EXPIRES_IN_SECONDS,
      };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  /** Revoke every access token for this account, including tokens copied to another device. */
  public static async revokeAllSessions(userId: string): Promise<void> {
    await db.update(users)
      .set({ tokenVersion: sql`${users.tokenVersion} + 1` })
      .where(eq(users.id, userId));
  }

  /**
   * Verifies and decodes a JWT token, ensuring the user exists and session has not been revoked
   */
  public static async verifyToken(token: string): Promise<User> {
    try {
      const decoded = jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
      const nowSeconds = Math.floor(Date.now() / 1000);
      if (!decoded.iat || decoded.iat > nowSeconds + 60 || nowSeconds - decoded.iat > JWT_EXPIRES_IN_SECONDS) {
        throw new Error('Authentication token is outside its allowed lifetime.');
      }
      if (!Number.isInteger(decoded.tokenVersion) || decoded.tokenVersion! < 1) {
        throw new Error('Authentication token is missing a valid session version.');
      }
      const userRecord = await db.query.users.findFirst({
        where: eq(users.id, decoded.sub),
      });

      if (!userRecord) {
        throw new Error('User not found');
      }

      // Check session revocation: tokenVersion must match database
      if (decoded.tokenVersion !== userRecord.tokenVersion) {
        throw new Error('Session has been revoked. Please sign in again.');
      }

      return {
        id: userRecord.id,
        email: userRecord.email || undefined,
        phone: userRecord.phone || undefined,
        displayName: userRecord.displayName || undefined,
        preferredName: userRecord.preferredName || undefined,
        avatarUrl: userRecord.avatarUrl || undefined,
        isAnonymous: userRecord.isAnonymous,
        isVerified: userRecord.isVerified,
        createdAt: userRecord.createdAt.toISOString(),
        lastLoginAt: userRecord.lastLoginAt?.toISOString(),
      };
    } catch {
      throw new Error('Authentication token invalid or expired.');
    }
  }
}
