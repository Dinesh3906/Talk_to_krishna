import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { User, UserPreferences, AuthSession, UpdatePreferencesDto, OtpPurpose } from '@talk-to-krisna/shared';
import { apiFetch, setApiAuthToken, setApiAuthTokenGetter } from '../lib/api-client';
import { getGuestDeviceId } from '../lib/device-id';
import { useCreditStore } from './credit.store';

const secureAuthStorage = {
  getItem: async (name: string): Promise<string | null> =>
    Platform.OS === 'web' ? null : SecureStore.getItemAsync(name),
  setItem: async (name: string, value: string): Promise<void> => {
    if (Platform.OS !== 'web') await SecureStore.setItemAsync(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(name);
  },
};

interface AuthState {
  user: User | null;
  profile: UserPreferences | null;
  token: string | null;
  isLoading: boolean;
  isHydrated: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  login: (email: string, pass: string) => Promise<void>;
  signup: (
    email: string,
    pass: string,
    displayName?: string,
    preferredName?: string
  ) => Promise<{ message: string; email: string; isVerified: boolean }>;
  verifyOtp: (email: string, code: string, purpose?: OtpPurpose) => Promise<void>;
  forgotPassword: (email: string) => Promise<{ message: string }>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<{ message: string }>;
  resendOtp: (email: string, purpose?: OtpPurpose) => Promise<{ message: string }>;
  loginWithGoogle: (idToken: string, googleUser?: { id?: string; email?: string; name?: string; givenName?: string }) => Promise<void>;
  loginAnonymous: (preferredName?: string) => Promise<void>;
  updatePreferences: (dto: UpdatePreferencesDto) => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      token: null,
      isLoading: false,
      isHydrated: false,
      error: null,

      initialize: async () => {
        const { token } = get();
        if (!token) return;

        setApiAuthToken(token);
        try {
          const data: { user: User; profile: UserPreferences } = await apiFetch('/auth/me');
          if (data?.user) {
            set({
              user: data.user,
              profile: data.profile || get().profile,
              error: null,
            });
          }
        } catch (err: any) {
          if (err?.details?.code === 'UNAUTHORIZED' || err?.code === 'AUTH_ERROR') {
            setApiAuthToken(null);
            set({ user: null, profile: null, token: null, error: null });
            return;
          }
          // Preserve a session through temporary network/provider failures.
          console.warn('[AuthStore] Session background refresh could not reach backend; retaining cached session.', err?.message);
        }
      },

  login: async (email: string, pass: string) => {
    set({ isLoading: true, error: null });
    try {
      const session: AuthSession = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), password: pass }),
      });
      setApiAuthToken(session.token);
      set({
        user: session.user,
        profile: session.profile || null,
        token: session.token,
        isLoading: false,
        error: null,
      });
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  signup: async (email: string, pass: string, displayName?: string, preferredName?: string) => {
    set({ isLoading: true, error: null });
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const result: { message: string; email: string; isVerified: boolean } = await apiFetch('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: normalizedEmail,
          password: pass,
          displayName,
          preferredName,
        }),
      });
      set({ isLoading: false, error: null });
      return result;
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  verifyOtp: async (email: string, code: string, purpose: OtpPurpose = 'SIGNUP_VERIFICATION') => {
    set({ isLoading: true, error: null });
    try {
      const session: AuthSession = await apiFetch('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: code.trim(),
          purpose,
        }),
      });
      setApiAuthToken(session.token);
      set({
        user: session.user,
        profile: session.profile || null,
        token: session.token,
        isLoading: false,
        error: null,
      });
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  forgotPassword: async (email: string) => {
    set({ isLoading: true, error: null });
    try {
      const result: { message: string } = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      set({ isLoading: false, error: null });
      return result;
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  resetPassword: async (email: string, code: string, newPassword: string) => {
    set({ isLoading: true, error: null });
    try {
      const result: { message: string } = await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newPassword,
        }),
      });
      set({ isLoading: false, error: null });
      return result;
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  resendOtp: async (email: string, purpose: OtpPurpose = 'SIGNUP_VERIFICATION') => {
    try {
      const result: { message: string } = await apiFetch('/auth/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), purpose }),
      });
      return result;
    } catch (err: any) {
      throw err;
    }
  },

  loginWithGoogle: async (
    idToken: string
  ) => {
    set({ isLoading: true, error: null });
    try {
      const session: AuthSession = await apiFetch('/auth/google', {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      });
      setApiAuthToken(session.token);
      set({
        user: session.user,
        profile: session.profile || null,
        token: session.token,
        isLoading: false,
        error: null,
      });
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  loginAnonymous: async (preferredName?: string) => {
    set({ isLoading: true, error: null });
    try {
      const deviceId = await getGuestDeviceId();
      const session: AuthSession = await apiFetch('/auth/anonymous', {
        method: 'POST',
        body: JSON.stringify({ preferredName, deviceId }),
      });
      setApiAuthToken(session.token);
      set({
        user: session.user,
        profile: session.profile || null,
        token: session.token,
        isLoading: false,
        error: null,
      });
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  updatePreferences: async (dto: UpdatePreferencesDto) => {
    try {
      const updatedProfile: UserPreferences = await apiFetch('/user/preferences', {
        method: 'PATCH',
        body: JSON.stringify(dto),
      });
      set((state) => ({
        profile: updatedProfile,
        user: state.user && dto.preferredName ? { ...state.user, preferredName: dto.preferredName } : state.user,
      }));
    } catch (err: any) {
      set({ error: err.message });
      throw err;
    }
  },

    logout: () => {
        // The server revokes all tokens for this account; clear the local secret immediately.
        void apiFetch('/auth/logout', { method: 'POST' }).catch(() => undefined);
        setApiAuthToken(null);
        useCreditStore.getState().setWallet(0);
        set({ user: null, profile: null, token: null, error: null });
      },
    }),
    {
      name: 'talk-to-krishna-auth-v1',
      storage: createJSONStorage(() => secureAuthStorage),
      partialize: (state) => ({
        user: state.user,
        profile: state.profile,
        // Web tokens stay in memory only; native tokens are stored via Keychain/Keystore.
        token: Platform.OS === 'web' ? null : state.token,
      }),
      onRehydrateStorage: () => (hydratedState, error) => {
        if (error) {
          console.warn('[AuthStore] Failed to rehydrate auth storage:', error);
        }
        if (hydratedState?.token) {
          setApiAuthToken(hydratedState.token);
        }
        // Remove pre-hardening tokens formerly persisted in AsyncStorage/localStorage.
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          window.localStorage.removeItem('talk-to-krishna-auth-v1');
        } else {
          void AsyncStorage.removeItem('talk-to-krishna-auth-v1').catch(() => undefined);
        }
        useAuthStore.setState({ isHydrated: true });
        if (hydratedState?.token) {
          // Asynchronously verify session in background without blocking or logging out
          void useAuthStore.getState().initialize();
        }
      },
    }
  )
);

setApiAuthTokenGetter(() => useAuthStore.getState()?.token ?? null);
