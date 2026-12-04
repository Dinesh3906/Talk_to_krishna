import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { darkTheme } from '../theme/colors';
import { useCreditStore } from '../store/credit.store';

export function CreditsPill() {
  const balance = useCreditStore((state) => state.balance);
  const openStore = useCreditStore((state) => state.openStore);
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.08, useNativeDriver: true, speed: 24, bounciness: 5 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 3 }),
    ]).start();
  }, [balance, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity style={styles.pill} onPress={openStore} activeOpacity={0.78} accessibilityRole="button" accessibilityLabel={`${balance} credits. Open credit store.`}>
        <Sparkles color={darkTheme.primary} size={14} fill={darkTheme.primary} />
        <Text style={styles.label}>{balance} Credits</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 34,
    borderRadius: 18,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(212,175,55,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.38)',
  },
  label: { color: darkTheme.primaryLight, fontSize: 12, fontWeight: '700' },
});
