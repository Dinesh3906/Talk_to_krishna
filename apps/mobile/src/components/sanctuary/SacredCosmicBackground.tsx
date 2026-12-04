import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from 'react-native-svg';

interface StarSpec {
  cx: number;
  cy: number;
  r: number;
  o: number;
  spark?: boolean;
  group: 'a' | 'b';
}

const STARS: StarSpec[] = [
  { cx: 28, cy: 48, r: 1.3, o: 0.75, group: 'a' },
  { cx: 86, cy: 26, r: 1.7, o: 0.9, spark: true, group: 'b' },
  { cx: 146, cy: 64, r: 1.1, o: 0.6, group: 'a' },
  { cx: 264, cy: 34, r: 1.5, o: 0.8, group: 'b' },
  { cx: 326, cy: 76, r: 1.9, o: 0.95, spark: true, group: 'a' },
  { cx: 374, cy: 46, r: 1.2, o: 0.65, group: 'b' },
  { cx: 54, cy: 136, r: 1.6, o: 0.85, spark: true, group: 'a' },
  { cx: 112, cy: 174, r: 1.0, o: 0.55, group: 'b' },
  { cx: 294, cy: 142, r: 1.3, o: 0.7, group: 'a' },
  { cx: 356, cy: 186, r: 1.6, o: 0.82, spark: true, group: 'b' },
  { cx: 22, cy: 248, r: 1.2, o: 0.65, group: 'a' },
  { cx: 74, cy: 284, r: 1.7, o: 0.88, spark: true, group: 'b' },
  { cx: 342, cy: 262, r: 1.3, o: 0.72, group: 'a' },
  { cx: 382, cy: 308, r: 1.6, o: 0.82, group: 'b' },
  { cx: 48, cy: 446, r: 1.3, o: 0.6, group: 'a' },
  { cx: 358, cy: 482, r: 1.4, o: 0.65, group: 'b' },
  { cx: 26, cy: 616, r: 1.6, o: 0.86, spark: true, group: 'a' },
  { cx: 92, cy: 652, r: 1.1, o: 0.62, group: 'b' },
  { cx: 186, cy: 626, r: 1.5, o: 0.82, spark: true, group: 'a' },
  { cx: 274, cy: 648, r: 1.8, o: 0.92, spark: true, group: 'b' },
  { cx: 354, cy: 622, r: 1.2, o: 0.68, group: 'a' },
  { cx: 144, cy: 706, r: 1.2, o: 0.55, group: 'b' },
  { cx: 244, cy: 720, r: 1.5, o: 0.76, group: 'a' },
  { cx: 330, cy: 698, r: 1.1, o: 0.6, group: 'b' },
];

export const SacredCosmicBackground: React.FC = () => {
  const { width, height } = Dimensions.get('window');
  const twinkleA = useRef(new Animated.Value(0.42)).current;
  const twinkleB = useRef(new Animated.Value(1)).current;
  const auraPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkleA, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(twinkleA, {
          toValue: 0.36,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkleB, {
          toValue: 0.36,
          duration: 2900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(twinkleB, {
          toValue: 1,
          duration: 2900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const loopAura = Animated.loop(
      Animated.sequence([
        Animated.timing(auraPulse, {
          toValue: 1,
          duration: 4200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(auraPulse, {
          toValue: 0,
          duration: 4200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    loopA.start();
    loopB.start();
    loopAura.start();

    return () => {
      loopA.stop();
      loopB.stop();
      loopAura.stop();
    };
  }, [twinkleA, twinkleB, auraPulse]);

  const auraOpacity = auraPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.68, 1],
  });
  const auraScale = auraPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.97, 1.04],
  });

  const renderStarGroup = (group: 'a' | 'b') =>
    STARS.filter((s) => s.group === group).map((star, idx) => (
      <G key={`star-${group}-${idx}`} opacity={star.o}>
        <Circle cx={star.cx} cy={star.cy} r={star.r} fill="#FDECC8" />
        {star.spark && (
          <Path
            d={`M${star.cx} ${star.cy - 6} L${star.cx + 1.2} ${star.cy - 1.2} L${star.cx + 6} ${star.cy} L${star.cx + 1.2} ${star.cy + 1.2} L${star.cx} ${star.cy + 6} L${star.cx - 1.2} ${star.cy + 1.2} L${star.cx - 6} ${star.cy} L${star.cx - 1.2} ${star.cy - 1.2} Z`}
            fill="#FDE68A"
          />
        )}
      </G>
    ));

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Deep Celestial Midnight Sky Gradient */}
      <LinearGradient
        colors={['#060A16', '#0B1021', '#18143E', '#101532', '#060A17']}
        locations={[0, 0.22, 0.5, 0.78, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Breathing Nebula & Warm Hero Glow */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { opacity: auraOpacity, transform: [{ scale: auraScale }] },
        ]}
      >
        <Svg
          width={width}
          height={height}
          viewBox="0 0 400 840"
          preserveAspectRatio="xMidYMid slice"
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <RadialGradient id="nebulaCenter" cx="50%" cy="22%" r="50%">
              <Stop offset="0%" stopColor="#6D4AFF" stopOpacity="0.28" />
              <Stop offset="45%" stopColor="#312E81" stopOpacity="0.16" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="goldAura" cx="50%" cy="20%" r="34%">
              <Stop offset="0%" stopColor="#F5D085" stopOpacity="0.24" />
              <Stop offset="55%" stopColor="#B8863B" stopOpacity="0.08" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="lowerNebula" cx="50%" cy="84%" r="46%">
              <Stop offset="0%" stopColor="#4F46E5" stopOpacity="0.22" />
              <Stop offset="45%" stopColor="#92400E" stopOpacity="0.10" />
              <Stop offset="100%" stopColor="#060A17" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="200" cy="192" r="230" fill="url(#nebulaCenter)" />
          <Circle cx="200" cy="178" r="154" fill="url(#goldAura)" />
          <Circle cx="200" cy="720" r="215" fill="url(#lowerNebula)" />
        </Svg>
      </Animated.View>

      {/* Intricate Golden Mandala Geometry & Constellations */}
      <Svg
        width={width}
        height={height}
        viewBox="0 0 400 840"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        {/* Central Sacred Mandala behind Hero */}
        <G opacity="0.17" stroke="#E6C27A" fill="none">
          <Circle cx="200" cy="182" r="158" strokeWidth="0.7" strokeDasharray="3 4" />
          <Circle cx="200" cy="182" r="134" strokeWidth="0.85" />
          <Circle cx="200" cy="182" r="108" strokeWidth="0.65" strokeDasharray="2 3" />
          {Array.from({ length: 16 }).map((_, i) => {
            const angle = (i * 22.5 * Math.PI) / 180;
            return (
              <Line
                key={`ray-${i}`}
                x1={200 + Math.cos(angle) * 78}
                y1={182 + Math.sin(angle) * 78}
                x2={200 + Math.cos(angle) * 158}
                y2={182 + Math.sin(angle) * 158}
                strokeWidth="0.6"
              />
            );
          })}
          {Array.from({ length: 12 }).map((_, i) => (
            <Path
              key={`petal-${i}`}
              d="M200 48 C215 72, 215 98, 200 116 C185 98, 185 72, 200 48 Z"
              strokeWidth="0.75"
              transform={`rotate(${i * 30} 200 182)`}
            />
          ))}
        </G>

        {/* Upper-left Sacred Geometry Yantra Lattice */}
        <G opacity="0.2" stroke="#E6C27A" fill="none" strokeWidth="0.75">
          <Polygon points="-12,110 48,145 -12,180" />
          <Polygon points="28,110 88,145 28,180" />
          <Polygon points="28,105 64,165 -8,165" strokeOpacity="0.65" />
          <Circle cx="28" cy="145" r="40" strokeDasharray="2 3" />
          <Line x1="-10" y1="145" x2="82" y2="145" />
        </G>

        {/* Upper-right Mandala Medallion */}
        <G opacity="0.18" stroke="#E6C27A" fill="none" strokeWidth="0.75">
          <Circle cx="394" cy="160" r="58" />
          <Circle cx="394" cy="160" r="42" strokeDasharray="2 3" />
          {Array.from({ length: 12 }).map((_, i) => (
            <Path
              key={`rm-${i}`}
              d="M394 102 C403 116, 403 132, 394 142 C385 132, 385 116, 394 102 Z"
              transform={`rotate(${i * 30} 394 160)`}
            />
          ))}
        </G>

        {/* Constellations */}
        <G opacity="0.34" stroke="#E6C27A" strokeWidth="0.75" fill="#FDE68A">
          <Path d="M332 235 L354 226 L364 252 L386 244" fill="none" />
          <Circle cx="332" cy="235" r="1.6" />
          <Circle cx="354" cy="226" r="1.9" />
          <Circle cx="364" cy="252" r="1.4" />
          <Circle cx="386" cy="244" r="1.7" />

          <Path d="M114 636 L146 618 L174 642 L198 622" fill="none" />
          <Circle cx="114" cy="636" r="1.6" />
          <Circle cx="146" cy="618" r="2.0" />
          <Circle cx="174" cy="642" r="1.5" />
          <Circle cx="198" cy="622" r="1.8" />

          <Path d="M236 624 L266 646 L298 626 L318 646" fill="none" />
          <Circle cx="236" cy="624" r="1.5" />
          <Circle cx="266" cy="646" r="2.0" />
          <Circle cx="298" cy="626" r="1.7" />
          <Circle cx="318" cy="646" r="1.5" />
        </G>

        {/* Bottom Radiant Sacred Lotus Horizon above Input Bar */}
        <G opacity="0.18" stroke="#E6C27A" fill="rgba(230, 194, 122, 0.05)" strokeWidth="0.85">
          <Circle cx="200" cy="760" r="126" strokeDasharray="3 4" fill="none" />
          <Circle cx="200" cy="760" r="90" fill="none" />
          {Array.from({ length: 12 }).map((_, i) => (
            <Path
              key={`bot-${i}`}
              d="M200 634 C218 666, 218 698, 200 722 C182 698, 182 666, 200 634 Z"
              transform={`rotate(${i * 30} 200 760)`}
            />
          ))}
        </G>
      </Svg>

      {/* Twinkling Starfield Layer A */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: twinkleA }]}>
        <Svg
          width={width}
          height={height}
          viewBox="0 0 400 840"
          preserveAspectRatio="xMidYMid slice"
          style={StyleSheet.absoluteFill}
        >
          {renderStarGroup('a')}
        </Svg>
      </Animated.View>

      {/* Twinkling Starfield Layer B */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: twinkleB }]}>
        <Svg
          width={width}
          height={height}
          viewBox="0 0 400 840"
          preserveAspectRatio="xMidYMid slice"
          style={StyleSheet.absoluteFill}
        >
          {renderStarGroup('b')}
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0B1021',
  },
});
