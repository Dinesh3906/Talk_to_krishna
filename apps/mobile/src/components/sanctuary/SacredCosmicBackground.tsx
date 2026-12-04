import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

const bgNebulaImg = require('../../../assets/images/sacred-bg-nebula.jpg');
const bgTopMandalasImg = require('../../../assets/images/sacred-bg-top.png');
const bgBottomLotusImg = require('../../../assets/images/sacred-bg-bottom.png');

const TOP_ASPECT = 920 / 500;
const BOTTOM_ASPECT = 920 / 484;

interface StarSpec {
  xPct: number;
  yPct: number;
  r: number;
  o: number;
  spark?: boolean;
  group: 'a' | 'b';
}

const TWINKLE_STARS: StarSpec[] = [
  { xPct: 0.08, yPct: 0.07, r: 1.2, o: 0.7, group: 'a' },
  { xPct: 0.22, yPct: 0.04, r: 1.6, o: 0.85, spark: true, group: 'b' },
  { xPct: 0.74, yPct: 0.09, r: 1.7, o: 0.9, spark: true, group: 'a' },
  { xPct: 0.91, yPct: 0.14, r: 1.3, o: 0.75, group: 'b' },
  { xPct: 0.14, yPct: 0.21, r: 1.5, o: 0.82, spark: true, group: 'a' },
  { xPct: 0.84, yPct: 0.26, r: 1.4, o: 0.78, spark: true, group: 'b' },
  { xPct: 0.07, yPct: 0.38, r: 1.2, o: 0.65, group: 'a' },
  { xPct: 0.92, yPct: 0.44, r: 1.5, o: 0.8, group: 'b' },
  { xPct: 0.12, yPct: 0.58, r: 1.3, o: 0.68, group: 'a' },
  { xPct: 0.88, yPct: 0.62, r: 1.4, o: 0.72, group: 'b' },
  { xPct: 0.19, yPct: 0.76, r: 1.6, o: 0.85, spark: true, group: 'a' },
  { xPct: 0.50, yPct: 0.82, r: 1.7, o: 0.9, spark: true, group: 'b' },
  { xPct: 0.79, yPct: 0.78, r: 1.5, o: 0.82, spark: true, group: 'a' },
];

export interface SacredCosmicBackgroundProps {
  /** Height of the bottom dock (e.g. SanctuaryInputBar) so the glowing lotus sits right above it */
  bottomOffset?: number;
}

export const SacredCosmicBackground: React.FC<SacredCosmicBackgroundProps> = ({
  bottomOffset = 0,
}) => {
  const { width, height } = useWindowDimensions();
  const safeW = Math.max(width, 320);
  const safeH = Math.max(height, 480);

  const twinkleA = useRef(new Animated.Value(0.35)).current;
  const twinkleB = useRef(new Animated.Value(0.95)).current;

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
          toValue: 0.28,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkleB, {
          toValue: 0.28,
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

    loopA.start();
    loopB.start();

    return () => {
      loopA.stop();
      loopB.stop();
    };
  }, [twinkleA, twinkleB]);

  // Portrait screens (phones + portrait tablets): full edge-to-edge width so corner mandalas anchor to edges.
  // Landscape screens: proportional centered ornament width so top/bottom mandalas never overwhelm vertical space.
  const isWideLandscape = safeW / safeH > 0.78;
  const decorWidth = isWideLandscape ? Math.min(safeW, Math.max(safeH * 0.78, 360)) : safeW;
  const topHeight = Math.round(decorWidth / TOP_ASPECT);
  const bottomHeight = Math.round(decorWidth / BOTTOM_ASPECT);
  const decorLeft = Math.round((safeW - decorWidth) / 2);

  const renderStarGroup = (group: 'a' | 'b') =>
    TWINKLE_STARS.filter((s) => s.group === group).map((star, idx) => {
      const cx = star.xPct * safeW;
      const cy = star.yPct * safeH;
      return (
        <G key={`star-${group}-${idx}`} opacity={star.o}>
          <Circle cx={cx} cy={cy} r={star.r} fill="#FDECC8" />
          {star.spark && (
            <Path
              d={`M${cx} ${cy - 5} L${cx + 1} ${cy - 1} L${cx + 5} ${cy} L${cx + 1} ${cy + 1} L${cx} ${cy + 5} L${cx - 1} ${cy + 1} L${cx - 5} ${cy} L${cx - 1} ${cy - 1} Z`}
              fill="#FDE68A"
            />
          )}
        </G>
      );
    });

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Full-Bleed Cosmic Nebula & Deep Space Starfield */}
      <Image
        source={bgNebulaImg}
        style={styles.fullBleedImage}
        resizeMode="cover"
      />

      {/* Top Mandala Crown & Constellations */}
      <Image
        source={bgTopMandalasImg}
        style={{
          position: 'absolute',
          top: 0,
          left: decorLeft,
          width: decorWidth,
          height: topHeight,
        }}
        resizeMode="contain"
      />

      {/* Bottom Lotus Horizon, Corner Mandalas & Constellations */}
      <Image
        source={bgBottomLotusImg}
        style={{
          position: 'absolute',
          bottom: bottomOffset,
          left: decorLeft,
          width: decorWidth,
          height: bottomHeight,
        }}
        resizeMode="contain"
      />

      {/* Subtle Twinkling Star Overlay */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: twinkleA }]}>
        <Svg width={safeW} height={safeH} style={StyleSheet.absoluteFill}>
          {renderStarGroup('a')}
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: twinkleB }]}>
        <Svg width={safeW} height={safeH} style={StyleSheet.absoluteFill}>
          {renderStarGroup('b')}
        </Svg>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#060A17',
    overflow: 'hidden',
  },
  fullBleedImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
});
