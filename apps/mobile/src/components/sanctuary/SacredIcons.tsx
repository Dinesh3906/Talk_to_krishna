import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, ImageSourcePropType, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const symbolAssets = {
  bow: require('../../../assets/images/symbols/symbol-bow.png'),
  dove: require('../../../assets/images/symbols/symbol-dove.png'),
  scales: require('../../../assets/images/symbols/symbol-scales.png'),
  flame: require('../../../assets/images/symbols/symbol-flame.png'),
  chariot: require('../../../assets/images/symbols/symbol-chariot.png'),
  lotus: require('../../../assets/images/symbols/symbol-lotus.png'),
  wheel: require('../../../assets/images/symbols/symbol-wheel.png'),
  meditate: require('../../../assets/images/symbols/symbol-meditate.png'),
} as const;

export const MandalaMenuIcon: React.FC<{ isBack?: boolean; size?: number }> = ({
  isBack = false,
  size = 44,
}) => (
  <View style={[styles.mandalaWrap, { width: size, height: size }]}>
    <Svg width={size} height={size} viewBox="0 0 44 44">
      <Defs>
        <RadialGradient id="menuGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#E6C27A" stopOpacity="0.28" />
          <Stop offset="70%" stopColor="#B8863B" stopOpacity="0.08" />
          <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx="22" cy="22" r="21" fill="url(#menuGlow)" />
      {/* Scalloped Outer Mandala Crown */}
      {Array.from({ length: 16 }).map((_, idx) => (
        <Path
          key={idx}
          d="M22 1.8 C23.4 4, 23.4 5.8, 22 7.2 C20.6 5.8, 20.6 4, 22 1.8 Z"
          fill="#E6C27A"
          fillOpacity="0.62"
          transform={`rotate(${idx * 22.5} 22 22)`}
        />
      ))}
      <Circle cx="22" cy="22" r="17.2" stroke="#E6C27A" strokeWidth="1.15" fill="rgba(11, 16, 33, 0.9)" />
      <Circle cx="22" cy="22" r="14.2" stroke="#B8863B" strokeWidth="0.7" strokeOpacity="0.8" fill="none" />
      {isBack ? (
        <Path
          d="M21.8 16.5 L16 22 L21.8 27.5 M16.5 22 L28 22"
          stroke="#FAF0DA"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ) : (
        <G stroke="#FAF0DA" strokeWidth="1.9" strokeLinecap="round">
          <Line x1="15.5" y1="17.3" x2="28.5" y2="17.3" />
          <Line x1="15.5" y1="22" x2="28.5" y2="22" />
          <Line x1="15.5" y1="26.7" x2="28.5" y2="26.7" />
        </G>
      )}
    </Svg>
  </View>
);

export const OrnatePlusIcon: React.FC<{ size?: number }> = ({ size = 38 }) => (
  <Svg width={size} height={size} viewBox="0 0 38 38">
    <Defs>
      <RadialGradient id="plusGlow" cx="50%" cy="50%" r="50%">
        <Stop offset="0%" stopColor="#E6C27A" stopOpacity="0.24" />
        <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
      </RadialGradient>
    </Defs>
    <Circle cx="19" cy="19" r="18" fill="url(#plusGlow)" />
    <Circle cx="19" cy="19" r="16.5" fill="rgba(17, 23, 46, 0.92)" stroke="#E6C27A" strokeWidth="1.05" strokeOpacity="0.65" />
    <Circle cx="19" cy="19" r="13.5" fill="none" stroke="#B8863B" strokeWidth="0.65" strokeOpacity="0.55" />
    <Line x1="19" y1="12.5" x2="19" y2="25.5" stroke="#F8E2AF" strokeWidth="1.9" strokeLinecap="round" />
    <Line x1="12.5" y1="19" x2="25.5" y2="19" stroke="#F8E2AF" strokeWidth="1.9" strokeLinecap="round" />
  </Svg>
);

export const KrishnaPeacockHalo: React.FC<{ size?: number; children: React.ReactNode }> = ({
  size = 112,
  children,
}) => {
  const haloPad = Math.round(size * 0.58);
  const haloSize = size + haloPad;
  const center = haloSize / 2;
  const featherRadius = size / 2 + haloPad * 0.27;
  const featherScale = size / 112;

  const breathe = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const breatheLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 42000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    breatheLoop.start();
    spinLoop.start();

    return () => {
      breatheLoop.stop();
      spinLoop.stop();
    };
  }, [breathe, spin]);

  const floatY = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [2, -3],
  });
  const glowScale = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1.06],
  });
  const glowOpacity = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [0.76, 1],
  });
  const spinDeg = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const fH = 13 * featherScale;
  const fW = 10.5 * featherScale;

  return (
    <Animated.View
      style={{
        width: haloSize,
        height: haloSize,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ translateY: floatY }],
      }}
    >
      {/* Pulsing Warm Radiant Celestial Halo */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { opacity: glowOpacity, transform: [{ scale: glowScale }] },
        ]}
      >
        <Svg width={haloSize} height={haloSize} viewBox={`0 0 ${haloSize} ${haloSize}`}>
          <Defs>
            <RadialGradient id="krishnaHaloGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#FDE68A" stopOpacity="0.65" />
              <Stop offset="45%" stopColor="#D4AF37" stopOpacity="0.34" />
              <Stop offset="76%" stopColor="#7C3AED" stopOpacity="0.14" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={center} cy={center} r={center - 1} fill="url(#krishnaHaloGlow)" />
        </Svg>
      </Animated.View>

      {/* Slowly Rotating Celestial Peacock Crown & Stardust Beads */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { transform: [{ rotate: spinDeg }] }]}
      >
        <Svg width={haloSize} height={haloSize} viewBox={`0 0 ${haloSize} ${haloSize}`}>
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = i * 30;
            const fy = center - featherRadius;
            return (
              <G key={`pf-${i}`} transform={`rotate(${angle} ${center} ${center})`}>
                <Path
                  d={`M${center} ${fy - fH} C${center + fW} ${fy - 4 * featherScale}, ${center + fW} ${fy + 9 * featherScale}, ${center} ${fy + 14 * featherScale} C${center - fW} ${fy + 9 * featherScale}, ${center - fW} ${fy - 4 * featherScale}, ${center} ${fy - fH} Z`}
                  fill="rgba(230, 194, 122, 0.22)"
                  stroke="#E6C27A"
                  strokeWidth={0.95 * featherScale}
                />
                <Ellipse
                  cx={center}
                  cy={fy - featherScale}
                  rx={4.8 * featherScale}
                  ry={6.4 * featherScale}
                  fill="#0F766E"
                  stroke="#FDE68A"
                  strokeWidth={0.7 * featherScale}
                />
                <Ellipse
                  cx={center}
                  cy={fy - 0.5 * featherScale}
                  rx={2.6 * featherScale}
                  ry={3.6 * featherScale}
                  fill="#1E3A8A"
                />
                <Circle cx={center} cy={fy - 1.5 * featherScale} r={1.05 * featherScale} fill="#FEF08A" />
              </G>
            );
          })}
          <Circle
            cx={center}
            cy={center}
            r={size / 2 + haloPad * 0.175}
            stroke="#FDE68A"
            strokeWidth="0.8"
            strokeOpacity="0.45"
            strokeDasharray="2 7"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Stationary Double Gold Portrait Frame */}
      <Svg
        pointerEvents="none"
        width={haloSize}
        height={haloSize}
        viewBox={`0 0 ${haloSize} ${haloSize}`}
        style={StyleSheet.absoluteFill}
      >
        <Circle cx={center} cy={center} r={size / 2 + 5} stroke="#E6C27A" strokeWidth="1.6" fill="none" />
        <Circle cx={center} cy={center} r={size / 2 + 2} stroke="#FDE68A" strokeWidth="0.8" strokeOpacity="0.85" fill="none" />
      </Svg>

      {/* Hero Portrait */}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          borderWidth: 1.5,
          borderColor: '#F6D992',
          backgroundColor: '#0B1021',
          shadowColor: '#FDE68A',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.45,
          shadowRadius: 16,
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
};

export type StarterLeftKind = 'bow' | 'dove' | 'scales' | 'flame';
export type StarterWatermarkKind = 'chariot' | 'lotus' | 'wheel' | 'meditate';

interface OpticalSpec {
  source: ImageSourcePropType;
  /** Multiplier on base box so wide vs tall symbols feel balanced visually */
  wFactor: number;
  hFactor: number;
  glowColor: string;
}

const LEFT_SYMBOL_SPECS: Record<StarterLeftKind, OpticalSpec> = {
  bow: { source: symbolAssets.bow, wFactor: 1.12, hFactor: 0.88, glowColor: '#FDE68A' },
  dove: { source: symbolAssets.dove, wFactor: 1.08, hFactor: 0.92, glowColor: '#FDE68A' },
  scales: { source: symbolAssets.scales, wFactor: 1.04, hFactor: 0.96, glowColor: '#E6C27A' },
  flame: { source: symbolAssets.flame, wFactor: 0.82, hFactor: 1.12, glowColor: '#F59E0B' },
};

const RIGHT_SYMBOL_SPECS: Record<StarterWatermarkKind, OpticalSpec> = {
  chariot: { source: symbolAssets.chariot, wFactor: 1.16, hFactor: 0.92, glowColor: '#FDE68A' },
  lotus: { source: symbolAssets.lotus, wFactor: 1.14, hFactor: 0.84, glowColor: '#FDE68A' },
  wheel: { source: symbolAssets.wheel, wFactor: 0.96, hFactor: 0.96, glowColor: '#F5D085' },
  meditate: { source: symbolAssets.meditate, wFactor: 0.98, hFactor: 0.96, glowColor: '#F59E0B' },
};

export const StarterLeftIcon: React.FC<{ kind: StarterLeftKind; size?: number }> = ({
  kind,
  size = 46,
}) => {
  const spec = LEFT_SYMBOL_SPECS[kind];
  const imgW = Math.round(size * spec.wFactor);
  const imgH = Math.round(size * spec.hFactor);
  const glowSize = Math.round(size * 1.18);
  const gradId = `leftGlow-${kind}`;

  return (
    <View style={[styles.symbolWrap, { width: size, height: size }]}>
      <Svg
        width={glowSize}
        height={glowSize}
        viewBox="0 0 40 40"
        style={styles.symbolGlow}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={gradId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={spec.glowColor} stopOpacity="0.28" />
            <Stop offset="65%" stopColor={spec.glowColor} stopOpacity="0.08" />
            <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="20" cy="20" r="20" fill={`url(#${gradId})`} />
      </Svg>
      <Image
        source={spec.source}
        style={{ width: imgW, height: imgH }}
        resizeMode="contain"
      />
    </View>
  );
};

export const StarterWatermarkIcon: React.FC<{ kind: StarterWatermarkKind; size?: number }> = ({
  kind,
  size = 60,
}) => {
  const spec = RIGHT_SYMBOL_SPECS[kind];
  const imgW = Math.round(size * spec.wFactor);
  const imgH = Math.round(size * spec.hFactor);
  const glowSize = Math.round(size * 1.15);
  const gradId = `wmGlow-${kind}`;

  return (
    <View style={[styles.symbolWrap, { width: imgW, height: imgH }]}>
      <Svg
        width={glowSize}
        height={glowSize}
        viewBox="0 0 40 40"
        style={styles.symbolGlow}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={gradId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={spec.glowColor} stopOpacity="0.24" />
            <Stop offset="70%" stopColor={spec.glowColor} stopOpacity="0.06" />
            <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="20" cy="20" r="20" fill={`url(#${gradId})`} />
      </Svg>
      <Image
        source={spec.source}
        style={{ width: imgW, height: imgH, opacity: 0.92 }}
        resizeMode="contain"
      />
    </View>
  );
};

export const OrnateInputCrest: React.FC<{ width?: number }> = ({ width = 96 }) => {
  const height = Math.round(width * (18 / 96));
  return (
    <Svg width={width} height={height} viewBox="0 0 96 18">
      <Path
        d="M4 15 Q26 15 35 8.5 Q42 2 48 2 Q54 2 61 8.5 Q70 15 92 15"
        stroke="#E6C27A"
        strokeWidth="1.35"
        fill="#0D1329"
      />
      <Path
        d="M42 12 C45 6.5, 51 6.5, 54 12 C51 14, 45 14, 42 12 Z"
        fill="#FDE68A"
        fillOpacity="0.88"
      />
      <Circle cx="48" cy="7.5" r="2.3" fill="#FEF08A" />
      <Circle cx="33" cy="11.5" r="1.4" fill="#D4AF37" />
      <Circle cx="63" cy="11.5" r="1.4" fill="#D4AF37" />
    </Svg>
  );
};

export const PeacockFluteSendIcon: React.FC<{ disabled?: boolean; height?: number }> = ({
  disabled = false,
  height = 40,
}) => {
  const width = Math.round(height * 1.4);
  return (
    <Svg width={width} height={height} viewBox="0 0 56 40" opacity={disabled ? 0.72 : 1}>
      <Defs>
        <SvgLinearGradient id="sendFluteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#B8863B" />
          <Stop offset="45%" stopColor="#FEF08A" />
          <Stop offset="100%" stopColor="#E6C27A" />
        </SvgLinearGradient>
        <RadialGradient id="sendSparkGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.35" />
          <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx="24" cy="20" r="19" fill="url(#sendSparkGlow)" />
      <G transform="rotate(-16 21 20)">
        <Path
          d="M6 20 C11 8, 26 6, 33 19 C28 31, 12 31, 6 20 Z"
          fill="#0F766E"
          fillOpacity="0.92"
          stroke="#5EEAD4"
          strokeWidth="1"
        />
        <Path d="M10 19 C15 11, 24 11, 29 19" stroke="#99F6E4" strokeWidth="0.7" fill="none" strokeOpacity="0.75" />
        <Ellipse cx="20" cy="19" rx="5.2" ry="6.2" fill="#1D4ED8" stroke="#FDE68A" strokeWidth="1" />
        <Circle cx="20" cy="19" r="2.5" fill="#0B1021" />
        <Circle cx="19" cy="17.8" r="0.95" fill="#FEF08A" />
      </G>
      <G transform="rotate(-24 34 22)">
        <Rect x="11" y="21.5" width="34" height="4.4" rx="2.2" fill="url(#sendFluteGrad)" />
        <Circle cx="22" cy="23.7" r="1.05" fill="#0B1021" />
        <Circle cx="27.5" cy="23.7" r="1.05" fill="#0B1021" />
        <Circle cx="33" cy="23.7" r="1.05" fill="#0B1021" />
        <Path d="M41 17.5 L51 23.7 L41 29.9 L43.8 23.7 Z" fill="#FEF08A" />
      </G>
    </Svg>
  );
};

const styles = StyleSheet.create({
  mandalaWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbolWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  symbolGlow: {
    position: 'absolute',
  },
});
