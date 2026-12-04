import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles } from 'lucide-react-native';
import { darkTheme } from '../theme/colors';
import { useCreditStore } from '../store/credit.store';

export function CreditsPill() {
  const balance = useCreditStore((state) => state.balance);
  const openStore = useCreditStore((state) => state.openStore);
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.07, useNativeDriver: true, speed: 24, bounciness: 5 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 3 }),
    ]).start();
  }, [balance, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        onPress={openStore}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`${balance} credits. Open credit store.`}
      >
        <LinearGradient
          colors={['rgba(76, 29, 149, 0.45)', 'rgba(30, 27, 75, 0.85)', 'rgba(180, 134, 59, 0.28)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pill}
        >
          <Sparkles color={darkTheme.primary} size={13} fill={darkTheme.primary} />
          <Text style={styles.label}>{balance} Credits</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 34,
    borderRadius: 18,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.55)',
    shadowColor: '#E6C27A',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  label: { color: darkTheme.primary, fontSize: 12, fontWeight: '700', letterSpacing: 0.2 },
});
