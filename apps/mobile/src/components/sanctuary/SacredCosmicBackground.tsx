import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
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

const STARS: Array<{ cx: number; cy: number; r: number; o: number; spark?: boolean }> = [
  { cx: 34, cy: 52, r: 1.2, o: 0.7 },
  { cx: 88, cy: 28, r: 1.6, o: 0.85, spark: true },
  { cx: 142, cy: 64, r: 1.0, o: 0.55 },
  { cx: 268, cy: 36, r: 1.4, o: 0.75 },
  { cx: 325, cy: 78, r: 1.8, o: 0.9, spark: true },
  { cx: 372, cy: 48, r: 1.1, o: 0.6 },
  { cx: 56, cy: 138, r: 1.5, o: 0.8, spark: true },
  { cx: 112, cy: 172, r: 0.9, o: 0.5 },
  { cx: 294, cy: 144, r: 1.2, o: 0.65 },
  { cx: 356, cy: 186, r: 1.4, o: 0.75 },
  { cx: 24, cy: 248, r: 1.1, o: 0.6 },
  { cx: 76, cy: 284, r: 1.6, o: 0.85, spark: true },
  { cx: 342, cy: 262, r: 1.2, o: 0.7 },
  { cx: 382, cy: 308, r: 1.5, o: 0.8 },
  { cx: 48, cy: 446, r: 1.2, o: 0.55 },
  { cx: 358, cy: 482, r: 1.3, o: 0.6 },
  { cx: 28, cy: 618, r: 1.5, o: 0.8, spark: true },
  { cx: 94, cy: 652, r: 1.0, o: 0.6 },
  { cx: 186, cy: 632, r: 1.3, o: 0.75 },
  { cx: 274, cy: 648, r: 1.7, o: 0.9, spark: true },
  { cx: 354, cy: 624, r: 1.1, o: 0.65 },
  { cx: 144, cy: 710, r: 1.1, o: 0.5 },
  { cx: 244, cy: 724, r: 1.4, o: 0.7 },
  { cx: 330, cy: 702, r: 1.0, o: 0.55 },
];

export const SacredCosmicBackground: React.FC = () => {
  const { width, height } = Dimensions.get('window');

  return (
    <View style={styles.container} pointerEvents="none">
      <LinearGradient
        colors={['#070B18', '#0B1021', '#151335', '#0D1228', '#080C1A']}
        locations={[0, 0.25, 0.52, 0.78, 1]}
        style={StyleSheet.absoluteFill}
      />

      <Svg
        width={width}
        height={height}
        viewBox="0 0 400 840"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <RadialGradient id="nebulaCenter" cx="50%" cy="24%" r="48%">
            <Stop offset="0%" stopColor="#6D4AFF" stopOpacity="0.24" />
            <Stop offset="45%" stopColor="#312E81" stopOpacity="0.14" />
            <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="goldAura" cx="50%" cy="22%" r="32%">
            <Stop offset="0%" stopColor="#E6C27A" stopOpacity="0.22" />
            <Stop offset="55%" stopColor="#B8863B" stopOpacity="0.06" />
            <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="lowerNebula" cx="50%" cy="84%" r="46%">
            <Stop offset="0%" stopColor="#4338CA" stopOpacity="0.20" />
            <Stop offset="55%" stopColor="#1E1B4B" stopOpacity="0.09" />
            <Stop offset="100%" stopColor="#080C1A" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* Nebula & Hero Aura */}
        <Circle cx="200" cy="200" r="220" fill="url(#nebulaCenter)" />
        <Circle cx="200" cy="185" r="145" fill="url(#goldAura)" />
        <Circle cx="200" cy="705" r="210" fill="url(#lowerNebula)" />

        {/* Central Intricate Golden Mandala behind Hero */}
        <G opacity="0.14" stroke="#E6C27A" fill="none">
          <Circle cx="200" cy="185" r="148" strokeWidth="0.7" strokeDasharray="3 4" />
          <Circle cx="200" cy="185" r="126" strokeWidth="0.8" />
          <Circle cx="200" cy="185" r="102" strokeWidth="0.6" strokeDasharray="2 3" />
          {Array.from({ length: 16 }).map((_, i) => {
            const angle = (i * 22.5 * Math.PI) / 180;
            const x1 = 200 + Math.cos(angle) * 76;
            const y1 = 185 + Math.sin(angle) * 76;
            const x2 = 200 + Math.cos(angle) * 148;
            const y2 = 185 + Math.sin(angle) * 148;
            return <Line key={`ray-${i}`} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="0.6" />;
          })}
          {Array.from({ length: 12 }).map((_, i) => {
            const rot = i * 30;
            return (
              <Path
                key={`petal-${i}`}
                d="M200 56 C214 78, 214 102, 200 118 C186 102, 186 78, 200 56 Z"
                strokeWidth="0.7"
                transform={`rotate(${rot} 200 185)`}
              />
            );
          })}
        </G>

        {/* Upper-left Sacred Geometry Lattice */}
        <G opacity="0.16" stroke="#E6C27A" fill="none" strokeWidth="0.7">
          <Polygon points="-12,110 48,145 -12,180" />
          <Polygon points="28,110 88,145 28,180" />
          <Circle cx="28" cy="145" r="38" strokeDasharray="2 3" />
          <Line x1="-10" y1="145" x2="78" y2="145" />
        </G>

        {/* Upper-right Mandala Crest */}
        <G opacity="0.14" stroke="#E6C27A" fill="none" strokeWidth="0.7">
          <Circle cx="395" cy="162" r="56" />
          <Circle cx="395" cy="162" r="40" strokeDasharray="2 3" />
          {Array.from({ length: 12 }).map((_, i) => (
            <Path
              key={`rm-${i}`}
              d="M395 106 C404 120, 404 134, 395 144 C386 134, 386 120, 395 106 Z"
              transform={`rotate(${i * 30} 395 162)`}
            />
          ))}
        </G>

        {/* Subtle Constellation Line Art (Right & Lower Sky) */}
        <G opacity="0.28" stroke="#E6C27A" strokeWidth="0.7" fill="#FDE68A">
          <Path d="M332 235 L354 226 L364 252 L386 244" fill="none" />
          <Circle cx="332" cy="235" r="1.5" />
          <Circle cx="354" cy="226" r="1.8" />
          <Circle cx="364" cy="252" r="1.4" />
          <Circle cx="386" cy="244" r="1.6" />

          <Path d="M120 638 L148 622 L176 644 L196 628" fill="none" />
          <Circle cx="120" cy="638" r="1.5" />
          <Circle cx="148" cy="622" r="1.8" />
          <Circle cx="176" cy="644" r="1.4" />
          <Circle cx="196" cy="628" r="1.7" />

          <Path d="M236 626 L264 646 L296 628 L314 648" fill="none" />
          <Circle cx="236" cy="626" r="1.4" />
          <Circle cx="264" cy="646" r="1.8" />
          <Circle cx="296" cy="628" r="1.6" />
          <Circle cx="314" cy="648" r="1.4" />
        </G>

        {/* Lower Faint Sacred Lotus Mandala */}
        <G opacity="0.11" stroke="#E6C27A" fill="none" strokeWidth="0.8">
          <Circle cx="200" cy="755" r="115" strokeDasharray="3 4" />
          <Circle cx="200" cy="755" r="82" />
          {Array.from({ length: 12 }).map((_, i) => (
            <Path
              key={`bot-${i}`}
              d="M200 640 C216 668, 216 696, 200 718 C184 696, 184 668, 200 640 Z"
              transform={`rotate(${i * 30} 200 755)`}
            />
          ))}
        </G>

        {/* Starfield & Twinkling Sparkles */}
        {STARS.map((star, idx) => (
          <G key={`star-${idx}`} opacity={star.o}>
            <Circle cx={star.cx} cy={star.cy} r={star.r} fill="#FDECC8" />
            {star.spark && (
              <Path
                d={`M${star.cx} ${star.cy - 5} L${star.cx + 1.1} ${star.cy - 1.1} L${star.cx + 5} ${star.cy} L${star.cx + 1.1} ${star.cy + 1.1} L${star.cx} ${star.cy + 5} L${star.cx - 1.1} ${star.cy + 1.1} L${star.cx - 5} ${star.cy} L${star.cx - 1.1} ${star.cy - 1.1} Z`}
                fill="#FDE68A"
              />
            )}
          </G>
        ))}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0B1021',
  },
});
