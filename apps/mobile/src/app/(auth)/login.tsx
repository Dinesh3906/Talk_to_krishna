import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ArrowLeft } from 'lucide-react-native';
import { useAuthStore } from '../../store/auth.store';
import { darkTheme } from '../../theme/colors';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { KrishnaAvatar } from '../../components/KrishnaAvatar';
import { checkBackendHealth } from '../../lib/api-client';
import { SacredCosmicBackground } from '../../components/sanctuary/SacredCosmicBackground';
import { KrishnaPeacockHalo } from '../../components/sanctuary/SacredIcons';
import { useSanctuaryLayout } from '../../theme/responsive';

type AuthMode = 'login' | 'signup' | 'verify_otp' | 'forgot_email' | 'forgot_reset';

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <SafeAreaView style={styles.container} onLayout={() => { SplashScreen.hideAsync().catch(() => {}); }}>
      <View style={[styles.formCard, { margin: 24, alignItems: 'center' }]}>
        <Text style={styles.cardTitle}>Sanctuary Interruption</Text>
        <Text style={styles.cardSubtitle}>
          {error?.message || 'An unexpected error occurred during authentication.'}
        </Text>
        <TouchableOpacity style={styles.submitButton} onPress={retry} activeOpacity={0.8}>
          <Text style={styles.submitButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default function LoginScreen() {

  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const layout = useSanctuaryLayout();
  const {
    login,
    signup,
    verifyOtp,
    forgotPassword,
    resetPassword,
    resendOtp,
    loginAnonymous,
    loginWithGoogle,
    isLoading,
    error,
  } = useAuthStore();

  const [mode, setMode] = useState<AuthMode>(params.mode === 'signup' ? 'signup' : 'login');
  useEffect(() => {
    if (params.mode === 'signup' || params.mode === 'login') {
      setMode(params.mode);
    }
  }, [params.mode]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Pre-warm backend connection as soon as login screen mounts
  useEffect(() => {
    checkBackendHealth().catch(() => {});
  }, []);

  // If already authenticated with a persistent token, seamlessly route to chat
  const token = useAuthStore((s) => s.token);
  useEffect(() => {
    if (token) {
      router.replace('/chat');
    }
  }, [token]);

  // Cooldown countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Universal Back Navigation Handler
  const handleGoBack = (): boolean => {
    if (mode === 'verify_otp') {
      setMode('signup');
      setLocalError(null);
      setInfoMessage(null);
      return true;
    }
    if (mode === 'forgot_reset') {
      setMode('forgot_email');
      setLocalError(null);
      setInfoMessage(null);
      return true;
    }
    if (mode === 'forgot_email') {
      setMode('login');
      setLocalError(null);
      setInfoMessage(null);
      return true;
    }
    if (mode === 'signup') {
      setMode('login');
      setLocalError(null);
      setInfoMessage(null);
      return true;
    }
    if (router.canGoBack()) {
      router.back();
      return true;
    }
    try {
      router.replace('/(auth)/onboarding');
      return true;
    } catch {}
    return false;
  };

  const getBackTitle = (): string => {
    if (mode === 'verify_otp') return 'Back to Edit Details';
    if (mode === 'forgot_reset') return 'Back to Email';
    if (mode === 'forgot_email') return 'Back to Sign In';
    if (mode === 'signup') return 'Back to Sign In';
    return 'Back to Welcome';
  };

  // Hardware Back Button listener for Android
  useEffect(() => {
    const onBackPress = () => handleGoBack();
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [mode]);

  const handleLoginSubmit = async () => {
    setLocalError(null);
    setInfoMessage(null);
    if (!email.trim() || !password.trim()) {
      setLocalError('Please enter both email and password.');
      return;
    }

    try {
      await login(email, password);
      router.replace('/chat');
    } catch (err: any) {
      if (err.message?.includes('not verified') || err.message?.includes('ACCOUNT_NOT_VERIFIED')) {
        setInfoMessage('Please enter the verification code sent to your email.');
        setResendCooldown(60);
        setMode('verify_otp');
      } else {
        setLocalError(err.message || 'Authentication failed. Please check your credentials.');
      }
    }
  };

  const handleSignupSubmit = async () => {
    setLocalError(null);
    setInfoMessage(null);
    if (!email.trim() || !password.trim()) {
      setLocalError('Please enter both email and password.');
      return;
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters long.');
      return;
    }

    try {
      const res = await signup(email, password, displayName.trim() || undefined);
      if (res?.isVerified) {
        router.replace('/chat');
        return;
      }
      setInfoMessage(`A 6-digit verification code was sent to ${email.trim().toLowerCase()}.`);
      setResendCooldown(60);
      setMode('verify_otp');
    } catch (err: any) {
      setLocalError(err.message || 'Signup failed. Please try again.');
    }
  };

  const handleVerifyOtpSubmit = async () => {
    setLocalError(null);
    if (otpCode.trim().length !== 6) {
      setLocalError('Please enter the complete 6-digit verification code.');
      return;
    }

    try {
      await verifyOtp(email, otpCode.trim(), 'SIGNUP_VERIFICATION');
      router.replace('/chat');
    } catch (err: any) {
      setLocalError(err.message || 'Invalid or expired verification code.');
    }
  };

  const handleResendOtp = async (purpose: 'SIGNUP_VERIFICATION' | 'PASSWORD_RESET' = 'SIGNUP_VERIFICATION') => {
    if (resendCooldown > 0) return;
    setLocalError(null);
    try {
      const res = await resendOtp(email, purpose);
      setInfoMessage(res.message || 'New verification code sent.');
      setResendCooldown(60);
    } catch (err: any) {
      setLocalError(err.message || 'Unable to resend code right now.');
    }
  };

  const handleForgotPasswordSubmit = async () => {
    setLocalError(null);
    setInfoMessage(null);
    if (!email.trim()) {
      setLocalError('Please enter your account email.');
      return;
    }

    try {
      const res = await forgotPassword(email);
      setInfoMessage(res.message);
      setResendCooldown(60);
      setMode('forgot_reset');
    } catch (err: any) {
      setLocalError(err.message || 'Unable to process request.');
    }
  };

  const handleResetPasswordSubmit = async () => {
    setLocalError(null);
    if (otpCode.trim().length !== 6) {
      setLocalError('Please enter the complete 6-digit verification code.');
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setLocalError('New password must be at least 8 characters long.');
      return;
    }

    try {
      const res = await resetPassword(email, otpCode.trim(), newPassword);
      setInfoMessage(res.message);
      setOtpCode('');
      setNewPassword('');
      setPassword('');
      setMode('login');
    } catch (err: any) {
      setLocalError(err.message || 'Password reset failed.');
    }
  };

  const handleGuestEntry = async () => {
    setLocalError(null);
    try {
      await loginAnonymous();
      router.replace('/chat');
    } catch (err: any) {
      setLocalError(err.message || 'Unable to start guest session.');
    }
  };

  const handleGoogleSuccess = async (idToken: string) => {
    setLocalError(null);
    try {
      await loginWithGoogle(idToken);
      router.replace('/chat');
    } catch (err: any) {
      setLocalError(err.message || 'Google authentication failed.');
    }
  };

  return (
    <SafeAreaView style={styles.container} onLayout={() => { SplashScreen.hideAsync().catch(() => {}); }}>
      <SacredCosmicBackground />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: layout.isTablet ? 36 : layout.isCompact ? 16 : 24,
              width: '100%',
              maxWidth: layout.isTablet ? 520 : undefined,
              alignSelf: 'center',
            },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Sacred Sanctuary Header */}
          <View style={styles.header}>
            <KrishnaPeacockHalo size={layout.loginHeroSize}>
              <KrishnaAvatar size={layout.loginHeroSize} />
            </KrishnaPeacockHalo>
            <Text style={[styles.appTitle, { fontSize: layout.welcomeTitleSize }]}>Talk to Krishna</Text>
            <Text style={styles.appTagline}>Timeless wisdom for the modern mind</Text>
          </View>

          {/* Top Back Navigation Bar */}
          <TouchableOpacity
            style={styles.topBackBar}
            onPress={handleGoBack}
            activeOpacity={0.7}
          >
            <ArrowLeft size={18} color={darkTheme.primary} />
            <Text style={styles.topBackBarText}>{getBackTitle()}</Text>
          </TouchableOpacity>

          {/* Mode Switcher Tabs (Only in standard login/signup mode) */}
          {(mode === 'login' || mode === 'signup') && (
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tabButton, mode === 'login' && styles.tabButtonActive]}
                onPress={() => {
                  setMode('login');
                  setLocalError(null);
                  setInfoMessage(null);
                }}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                  Sign In
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.tabButton, mode === 'signup' && styles.tabButtonActive]}
                onPress={() => {
                  setMode('signup');
                  setLocalError(null);
                  setInfoMessage(null);
                }}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Informational Message */}
          {infoMessage && (
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>{infoMessage}</Text>
            </View>
          )}

          {/* Error Message */}
          {(localError || error) && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{localError || error}</Text>
              {(localError || error)?.includes('guest') && (
                <View style={styles.errorActionRow}>
                  <TouchableOpacity
                    style={styles.errorActionBtn}
                    onPress={() => {
                      setMode('signup');
                      setLocalError(null);
                    }}
                  >
                    <Text style={styles.errorActionBtnText}>Sign Up</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.errorActionBtn, styles.errorActionBtnSecondary]}
                    onPress={() => {
                      setMode('login');
                      setLocalError(null);
                    }}
                  >
                    <Text style={styles.errorActionBtnText}>Sign In</Text>
                  </TouchableOpacity>
                </View>
              )}
              {(localError || error)?.includes('already exists') && (
                <View style={styles.errorActionRow}>
                  <TouchableOpacity
                    style={styles.errorActionBtn}
                    onPress={() => {
                      setMode('login');
                      setLocalError(null);
                    }}
                  >
                    <Text style={styles.errorActionBtnText}>Switch to Sign In</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.errorActionBtn, styles.errorActionBtnSecondary]}
                    onPress={() => {
                      setMode('forgot_email');
                      setLocalError(null);
                    }}
                  >
                    <Text style={styles.errorActionBtnText}>Forgot Password?</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {/* FORM: Standard Login / Signup */}
          {(mode === 'login' || mode === 'signup') && (
            <View style={styles.formCard}>
              {mode === 'signup' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Your Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Arjuna"
                    placeholderTextColor={darkTheme.textMuted}
                    value={displayName}
                    onChangeText={setDisplayName}
                    autoCapitalize="words"
                  />
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  placeholderTextColor={darkTheme.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.inputLabel}>Password</Text>
                  {mode === 'login' && (
                    <TouchableOpacity
                      onPress={() => {
                        setMode('forgot_email');
                        setLocalError(null);
                        setInfoMessage(null);
                      }}
                    >
                      <Text style={styles.forgotLink}>Forgot Password?</Text>
                    </TouchableOpacity>
                  )}
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={darkTheme.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>

              <TouchableOpacity
                style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                onPress={mode === 'signup' ? handleSignupSubmit : handleLoginSubmit}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#0B0F19" />
                ) : (
                  <Text style={styles.submitButtonText}>
                    {mode === 'signup' ? 'Create Account' : 'Sign In'}
                  </Text>
                )}
              </TouchableOpacity>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or continue with</Text>
                <View style={styles.dividerLine} />
              </View>

              <GoogleSignInButton
                onSuccess={handleGoogleSuccess}
                onError={(err) => setLocalError(err)}
                disabled={isLoading}
              />

              <TouchableOpacity
                style={styles.guestButton}
                onPress={handleGuestEntry}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                <Text style={styles.guestButtonText}>Continue as Guest</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* FORM: OTP Verification View */}
          {mode === 'verify_otp' && (
            <View style={styles.formCard}>
              <Text style={styles.cardTitle}>Verify Your Email</Text>
              <Text style={styles.cardSubtitle}>
                Enter the 6-digit code sent to <Text style={styles.highlightText}>{email}</Text>
                {'\n\n'}
                <Text style={styles.spamNote}>Please check your Inbox and Spam/Junk folder.</Text>
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Verification Code</Text>
                <TextInput
                  style={[styles.input, styles.otpInput]}
                  placeholder="123456"
                  placeholderTextColor={darkTheme.textMuted}
                  value={otpCode}
                  onChangeText={setOtpCode}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                />
              </View>

              <TouchableOpacity
                style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                onPress={handleVerifyOtpSubmit}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#0B0F19" />
                ) : (
                  <Text style={styles.submitButtonText}>Verify & Enter Sanctuary</Text>
                )}
              </TouchableOpacity>

              <View style={styles.resendRow}>
                <TouchableOpacity
                  onPress={() => handleResendOtp('SIGNUP_VERIFICATION')}
                  disabled={resendCooldown > 0 || isLoading}
                >
                  <Text style={[styles.resendText, resendCooldown > 0 && styles.resendTextDisabled]}>
                    {resendCooldown > 0 ? `Resend Code in ${resendCooldown}s` : 'Resend Code'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setMode('signup');
                    setLocalError(null);
                    setInfoMessage(null);
                  }}
                >
                  <Text style={styles.backLink}>Change Email</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* FORM: Forgot Password - Step 1 Email */}
          {mode === 'forgot_email' && (
            <View style={styles.formCard}>
              <Text style={styles.cardTitle}>Reset Password</Text>
              <Text style={styles.cardSubtitle}>
                Enter your account email to receive a password reset code.
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  placeholderTextColor={darkTheme.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <TouchableOpacity
                style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                onPress={handleForgotPasswordSubmit}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#0B0F19" />
                ) : (
                  <Text style={styles.submitButtonText}>Send Reset Code</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setMode('login');
                  setLocalError(null);
                  setInfoMessage(null);
                }}
              >
                <Text style={styles.cancelButtonText}>Back to Sign In</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* FORM: Forgot Password - Step 2 Code & New Password */}
          {mode === 'forgot_reset' && (
            <View style={styles.formCard}>
              <Text style={styles.cardTitle}>Set New Password</Text>
              <Text style={styles.cardSubtitle}>
                Enter the code sent to <Text style={styles.highlightText}>{email}</Text> along with your new password.
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Verification Code</Text>
                <TextInput
                  style={[styles.input, styles.otpInput]}
                  placeholder="123456"
                  placeholderTextColor={darkTheme.textMuted}
                  value={otpCode}
                  onChangeText={setOtpCode}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>New Password</Text>
                <TextInput
                  style={styles.input}
                  placeholder="At least 8 characters"
                  placeholderTextColor={darkTheme.textMuted}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry
                />
              </View>

              <TouchableOpacity
                style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                onPress={handleResetPasswordSubmit}
                disabled={isLoading}
                activeOpacity={0.8}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#0B0F19" />
                ) : (
                  <Text style={styles.submitButtonText}>Update Password & Sign In</Text>
                )}
              </TouchableOpacity>

              <View style={styles.resendRow}>
                <TouchableOpacity
                  onPress={() => handleResendOtp('PASSWORD_RESET')}
                  disabled={resendCooldown > 0 || isLoading}
                >
                  <Text style={[styles.resendText, resendCooldown > 0 && styles.resendTextDisabled]}>
                    {resendCooldown > 0 ? `Resend Code in ${resendCooldown}s` : 'Resend Code'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setMode('login');
                    setLocalError(null);
                  }}
                >
                  <Text style={styles.backLink}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1021',
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  header: {
    alignItems: 'center',
    marginBottom: 18,
  },
  appTitle: {
    color: '#F5D692',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 4,
    marginBottom: 4,
  },
  appTagline: {
    color: darkTheme.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#131A2B',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabButtonActive: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: darkTheme.primary,
  },
  tabText: {
    color: darkTheme.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextActive: {
    color: darkTheme.primary,
    fontWeight: '700',
  },
  infoBox: {
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    borderWidth: 1,
    borderColor: '#3B82F6',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  infoText: {
    color: '#93C5FD',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: 'rgba(14, 21, 45, 0.86)',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.36)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
  },
  cardTitle: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  cardSubtitle: {
    color: darkTheme.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 18,
  },
  highlightText: {
    color: darkTheme.primary,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  inputLabel: {
    color: darkTheme.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 6,
  },
  forgotLink: {
    color: darkTheme.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#0B0F19',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#F8FAFC',
    fontSize: 15,
  },
  otpInput: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 8,
    paddingVertical: 14,
  },
  submitButton: {
    backgroundColor: darkTheme.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: darkTheme.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 4,
    marginBottom: 14,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#0B0F19',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#1E293B',
  },
  dividerText: {
    color: darkTheme.textMuted,
    fontSize: 12,
    paddingHorizontal: 12,
  },
  guestButton: {
    borderWidth: 1,
    borderColor: '#334155',
    backgroundColor: 'transparent',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestButtonText: {
    color: darkTheme.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 4,
  },
  resendText: {
    color: darkTheme.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  resendTextDisabled: {
    color: darkTheme.textMuted,
  },
  backLink: {
    color: darkTheme.textSecondary,
    fontSize: 13,
  },
  cancelButton: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: darkTheme.textSecondary,
    fontSize: 13,
  },
  topBackBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignSelf: 'flex-start',
  },
  topBackBarText: {
    color: darkTheme.primary,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  errorActionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
  },
  errorActionBtn: {
    backgroundColor: '#1E293B',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: darkTheme.primary,
    marginHorizontal: 4,
  },
  errorActionBtnSecondary: {
    borderColor: '#475569',
  },
  errorActionBtnText: {
    color: darkTheme.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  spamNote: {
    color: darkTheme.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
  },
});
