import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Asset } from 'expo-asset';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '../store/auth.store';
import { darkTheme } from '../theme/colors';
import { KrishnaAvatar } from '../components/KrishnaAvatar';

const queryClient = new QueryClient();

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <View style={styles.errorContainer}>
      <View style={styles.errorIconCircle}>
        <KrishnaAvatar size={58} />
      </View>
      <Text style={styles.errorTitle}>Sanctuary Interruption</Text>
      <Text style={styles.errorMessage}>
        {error?.message || 'An unexpected occurrence paused the dialogue.'}
      </Text>
      <TouchableOpacity style={styles.retryButton} onPress={retry} activeOpacity={0.8}>
        <Text style={styles.retryText}>Restore Connection</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function RootLayout() {
  const initialize = useAuthStore((s) => s.initialize);

  useEffect(() => {
    // Preload core sanctuary images so the first frame paints immediately without blank/black delay
    Asset.loadAsync([
      require('../../assets/images/sacred-bg-nebula.jpg'),
      require('../../assets/images/sacred-bg-top.png'),
      require('../../assets/images/sacred-bg-bottom.png'),
      require('../../assets/images/krishna-hero-sacred.png'),
      require('../../assets/images/symbols/symbol-bow.png'),
      require('../../assets/images/symbols/symbol-chariot.png'),
      require('../../assets/images/symbols/symbol-dove.png'),
      require('../../assets/images/symbols/symbol-lotus.png'),
      require('../../assets/images/symbols/symbol-scales.png'),
      require('../../assets/images/symbols/symbol-wheel.png'),
      require('../../assets/images/symbols/symbol-flame.png'),
      require('../../assets/images/symbols/symbol-meditate.png'),
    ]).catch(() => {});

    initialize().catch(() => {});
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <StatusBar style="light" backgroundColor="#0B1021" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: '#0B1021' },
            headerTintColor: '#E6C27A',
            headerTitleStyle: { fontWeight: '600', color: '#F8FAFC' },
            contentStyle: { backgroundColor: '#0B1021' },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
          <Stack.Screen name="chat" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="chat/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="conversations/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="profile" options={{ headerShown: false }} />
          <Stack.Screen name="subscription" options={{ headerShown: false }} />
          <Stack.Screen name="about" options={{ headerShown: false }} />
        </Stack>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    backgroundColor: '#0B0F19',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#161F30',
    borderColor: '#D4AF37',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  errorOm: {
    fontSize: 28,
    color: '#D4AF37',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 10,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    lineHeight: 22,
    color: '#94A3B8',
    textAlign: 'center',
    maxWidth: 320,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#D4AF37',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
  },
  retryText: {
    color: '#0B0F19',
    fontWeight: '700',
    fontSize: 15,
  },
});

