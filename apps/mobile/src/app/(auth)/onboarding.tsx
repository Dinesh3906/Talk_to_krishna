import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { darkTheme } from '../../theme/colors';
import { checkBackendHealth } from '../../lib/api-client';
import { useAuthStore } from '../../store/auth.store';
import { SacredCosmicBackground } from '../../components/sanctuary/SacredCosmicBackground';
import { KrishnaPeacockHalo } from '../../components/sanctuary/SacredIcons';
import { KrishnaAvatar } from '../../components/KrishnaAvatar';
import { useSanctuaryLayout } from '../../theme/responsive';

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <SafeAreaView style={styles.safeArea} onLayout={() => { SplashScreen.hideAsync().catch(() => {}); }}>
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={styles.title}>Notice</Text>
        <Text style={styles.description}>{error?.message || 'An error occurred.'}</Text>
        <TouchableOpacity style={[styles.actionButton, { marginTop: 24, paddingHorizontal: 32 }]} onPress={retry}>
          <Text style={styles.actionButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const layout = useSanctuaryLayout();
  const token = useAuthStore((s) => s.token);

  React.useEffect(() => {
    checkBackendHealth().catch(() => {});
    if (token) {
      router.replace('/chat');
    }
  }, [token]);

  const handleStart = () => {
    router.push('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea} onLayout={() => { SplashScreen.hideAsync().catch(() => {}); }}>
      <SacredCosmicBackground />
      <View
        style={[
          styles.container,
          {
            padding: layout.isTablet ? 36 : layout.isCompact ? 18 : 24,
            width: '100%',
            maxWidth: layout.isTablet ? 600 : undefined,
            alignSelf: 'center',
          },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.brandTitle, layout.isTablet && { fontSize: 18 }]}>Talk to Krishna</Text>
          <TouchableOpacity onPress={handleStart} activeOpacity={0.7}>
            <Text style={[styles.skipButton, layout.isTablet && { fontSize: 15 }]}>Sign In</Text>
          </TouchableOpacity>
        </View>

        {/* Single Welcome Slide */}
        <View style={styles.content}>
          <View style={styles.haloSpacer}>
            <KrishnaPeacockHalo size={layout.onboardingHeroSize}>
              <KrishnaAvatar size={layout.onboardingHeroSize} />
            </KrishnaPeacockHalo>
          </View>

          <View style={styles.accentBadge}>
            <Text style={styles.accentBadgeText}>Timeless Guidance</Text>
          </View>

          <Text style={[styles.title, { fontSize: layout.welcomeTitleSize }]}>
            A Guide for Life’s Battlefield
          </Text>
          <Text
            style={[
              styles.description,
              {
                fontSize: layout.isTablet ? 16.5 : layout.isCompact ? 13.5 : 15,
                lineHeight: layout.isTablet ? 26 : 23,
              },
            ]}
          >
            Like Arjuna at Kurukshetra, we all face moments of overwhelm, heartbreak, and difficult moral choices.
            Here, speak your heart freely and receive authentic wisdom drawn from the Mahabharata and Bhagavad Gita.
          </Text>
        </View>

        {/* Action Button */}
        <View style={styles.footer}>
          <TouchableOpacity onPress={handleStart} activeOpacity={0.85}>
            <LinearGradient
              colors={['#F5D692', '#E6C27A', '#B8863B']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.actionButton}
            >
              <Text style={styles.actionButtonText}>Enter the Sanctuary</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B1021',
  },
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
  },
  brandTitle: {
    color: darkTheme.primary,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  skipButton: {
    color: darkTheme.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    marginVertical: 'auto',
    alignItems: 'center',
  },
  haloSpacer: {
    marginBottom: 14,
  },
  accentBadge: {
    backgroundColor: 'rgba(230, 194, 122, 0.14)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.55)',
    marginBottom: 16,
  },
  accentBadgeText: {
    color: darkTheme.primary,
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    fontSize: 26,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '700',
    color: '#F5D692',
    lineHeight: 34,
    marginBottom: 14,
    textAlign: 'center',
  },
  description: {
    fontSize: 15,
    color: darkTheme.textSecondary,
    lineHeight: 24,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  footer: {
    paddingBottom: 24,
  },
  actionButton: {
    backgroundColor: darkTheme.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: darkTheme.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  actionButtonText: {
    color: '#0B0F19',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
