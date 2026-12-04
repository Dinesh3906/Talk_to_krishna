import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { darkTheme } from '../theme/colors';
import { useCreditStore } from '../store/credit.store';

const GoldCoinMark: React.FC = () => (
  <View style={styles.coinWrap}>
    <Svg width={14} height={14} viewBox="0 0 14 14">
      <Circle cx="7" cy="7" r="6" stroke="#E6C27A" strokeWidth="1.2" fill="rgba(230, 194, 122, 0.16)" />
      <Circle cx="7" cy="7" r="2.6" fill="#F5D692" />
    </Svg>
  </View>
);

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
          colors={['rgba(20, 27, 54, 0.92)', 'rgba(13, 18, 38, 0.96)', 'rgba(42, 34, 20, 0.45)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pill}
        >
          <GoldCoinMark />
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
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.52)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  coinWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { color: darkTheme.primary, fontSize: 12, fontWeight: '700', letterSpacing: 0.2 },
});
