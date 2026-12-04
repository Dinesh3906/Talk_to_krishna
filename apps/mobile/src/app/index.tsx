import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { Redirect, useRootNavigationState } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '../store/auth.store';
import { darkTheme } from '../theme/colors';
import { KrishnaAvatar } from '../components/KrishnaAvatar';
import { checkBackendHealth } from '../lib/api-client';
import { SacredCosmicBackground } from '../components/sanctuary/SacredCosmicBackground';
import { KrishnaPeacockHalo } from '../components/sanctuary/SacredIcons';
import { useSanctuaryLayout } from '../theme/responsive';

export default function InitialSplashScreen() {
  const rootNavigationState = useRootNavigationState();
  const layout = useSanctuaryLayout();
  const token = useAuthStore((s) => s.token);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const [fallbackReady, setFallbackReady] = useState(false);

  useEffect(() => {
    // Silently pre-warm server & database pool early
    checkBackendHealth().catch(() => {});

    // Safety fallback if AsyncStorage hydration takes longer than 700ms
    const timer = setTimeout(() => {
      setFallbackReady(true);
    }, 700);
    return () => clearTimeout(timer);
  }, []);

  // Only redirect once the Expo Router Root Layout navigator is mounted AND auth is ready
  if (rootNavigationState?.key && (isHydrated || fallbackReady)) {
    return <Redirect href={token ? '/chat' : '/(auth)/onboarding'} />;
  }

  return (
    <View
      style={styles.container}
      onLayout={() => {
        SplashScreen.hideAsync().catch(() => {});
      }}
    >
      <SacredCosmicBackground />
      <View style={styles.haloWrap}>
        <KrishnaPeacockHalo size={layout.splashHeroSize}>
          <KrishnaAvatar size={layout.splashHeroSize} />
        </KrishnaPeacockHalo>
      </View>
      <Text style={[styles.title, { fontSize: layout.welcomeTitleSize + 2 }]}>Talk to Krishna</Text>
      <Text style={[styles.subtitle, { fontSize: layout.isTablet ? 17 : 15 }]}>
        Timeless wisdom for the modern mind
      </Text>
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
