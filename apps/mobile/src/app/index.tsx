import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '../store/auth.store';
import { darkTheme } from '../theme/colors';
import { KrishnaAvatar } from '../components/KrishnaAvatar';
import { checkBackendHealth } from '../lib/api-client';
import { SacredCosmicBackground } from '../components/sanctuary/SacredCosmicBackground';
import { KrishnaPeacockHalo } from '../components/sanctuary/SacredIcons';

export default function InitialSplashScreen() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  useEffect(() => {
    // Hide the native splash screen immediately when component mounts
    SplashScreen.hideAsync().catch(() => { });

    // Silently pre-warm Render server & database pool early to eliminate cold starts
    checkBackendHealth().catch(() => { });

    // If storage is already hydrated or a token is already present in store
    if (isHydrated || token) {
      const timer = setTimeout(() => {
        const activeToken = useAuthStore.getState().token;
        if (activeToken) {
          router.replace('/chat');
        } else {
          router.replace('/(auth)/onboarding');
        }
      }, 350);
      return () => clearTimeout(timer);
    }

    // Awaiting AsyncStorage hydration with fallback
    const fallbackTimer = setTimeout(() => {
      const currentToken = useAuthStore.getState().token;
      if (currentToken) {
        router.replace('/chat');
      } else {
        router.replace('/(auth)/onboarding');
      }
    }, 1200);
    return () => clearTimeout(fallbackTimer);
  }, [token, isHydrated]);

  return (
    <View style={styles.container}>
      <SacredCosmicBackground />
      <View style={styles.haloWrap}>
        <KrishnaPeacockHalo size={108}>
          <KrishnaAvatar size={108} />
        </KrishnaPeacockHalo>
      </View>
      <Text style={styles.title}>Talk to Krishna</Text>
      <Text style={styles.subtitle}>Timeless wisdom for the modern mind</Text>
      <ActivityIndicator size="small" color={darkTheme.primary} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1021',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  haloWrap: {
    marginBottom: 16,
  },
  title: {
    fontSize: 29,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '700',
    color: darkTheme.primary,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: darkTheme.textSecondary,
    textAlign: 'center',
  },
  loader: {
    marginTop: 40,
  },
});
