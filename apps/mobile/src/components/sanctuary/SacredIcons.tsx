import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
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

export const MandalaMenuIcon: React.FC<{ isBack?: boolean }> = ({ isBack = false }) => (
  <View style={styles.mandalaWrap}>
    <Svg width={44} height={44} viewBox="0 0 44 44">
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
          d="M25.5 16 L19 22 L25.5 28 M19.5 22 L28 22"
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

export const OrnatePlusIcon: React.FC = () => (
  <Svg width={38} height={38} viewBox="0 0 38 38">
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
  const haloSize = size + 68;
  const center = haloSize / 2;
  const featherRadius = size / 2 + 19;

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
                {/* Radiant Filigree Feather Plume */}
                <Path
                  d={`M${center} ${fy - 13} C${center + 10.5} ${fy - 4}, ${center + 10.5} ${fy + 9}, ${center} ${fy + 14} C${center - 10.5} ${fy + 9}, ${center - 10.5} ${fy - 4}, ${center} ${fy - 13} Z`}
                  fill="rgba(230, 194, 122, 0.22)"
                  stroke="#E6C27A"
                  strokeWidth="0.95"
                />
                {/* Emerald-Teal Feather Halo */}
                <Ellipse cx={center} cy={fy - 1} rx="4.8" ry="6.4" fill="#0F766E" stroke="#FDE68A" strokeWidth="0.7" />
                {/* Royal Sapphire Eye */}
                <Ellipse cx={center} cy={fy - 0.5} rx="2.6" ry="3.6" fill="#1E3A8A" />
                {/* Luminous Gold Core */}
                <Circle cx={center} cy={fy - 1.5} r="1.05" fill="#FEF08A" />
              </G>
            );
          })}
          {/* Delicate Orbiting Stardust Ring */}
          <Circle
            cx={center}
            cy={center}
            r={size / 2 + 12}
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

export const StarterLeftIcon: React.FC<{ kind: StarterLeftKind }> = ({ kind }) => {
  switch (kind) {
    case 'bow':
      return (
        <Svg width={42} height={42} viewBox="0 0 42 42">
          <Defs>
            <RadialGradient id="bowGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#FDE68A" stopOpacity="0.32" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="21" cy="21" r="20" fill="url(#bowGlow)" />
          <Path d="M12 7 C27 12, 27 30, 12 35" stroke="#F6D58E" strokeWidth="2.1" fill="none" strokeLinecap="round" />
          <Path d="M12 7 C15 12, 15 30, 12 35" stroke="#B8863B" strokeWidth="0.7" fill="none" strokeOpacity="0.55" />
          <Line x1="12" y1="7" x2="12" y2="35" stroke="#E6C27A" strokeWidth="0.95" strokeOpacity="0.7" />
          <Line x1="6" y1="21" x2="35" y2="21" stroke="#FEF08A" strokeWidth="1.8" strokeLinecap="round" />
          <Path d="M29.5 16.8 L36 21 L29.5 25.2 Z" fill="#FDE68A" />
          <Path d="M6.5 18.2 L10.5 21 L6.5 23.8" stroke="#E6C27A" strokeWidth="1.35" fill="none" strokeLinecap="round" />
        </Svg>
      );
    case 'dove':
      return (
        <Svg width={42} height={42} viewBox="0 0 42 42">
          <Defs>
            <RadialGradient id="doveGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.28" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="21" cy="21" r="20" fill="url(#doveGlow)" />
          {/* Wing Plume */}
          <Path
            d="M15 20 C11 12, 14 7, 20 8 C19 13, 18 16, 17 19"
            stroke="#FAF0DA"
            strokeWidth="1.5"
            fill="rgba(250, 240, 218, 0.24)"
            strokeLinecap="round"
          />
          <Path
            d="M9 26 C13 22, 15 15, 22 12 C21 16, 23 18, 29 17 C31.5 16.5, 33.5 17.8, 32.5 20 C29 22, 26 25, 22 27.5 C17 30, 12 29.5, 7.5 28 Z"
            stroke="#F8E7BF"
            strokeWidth="1.55"
            fill="rgba(250, 240, 218, 0.22)"
            strokeLinejoin="round"
          />
          {/* Olive Branch */}
          <Path d="M32 19.5 Q36 21 38 18" stroke="#A7F3D0" strokeWidth="1.15" fill="none" strokeLinecap="round" />
          <Circle cx="35.5" cy="18.6" r="1.1" fill="#A7F3D0" />
          <Circle cx="30" cy="18.6" r="0.9" fill="#0B1021" />
        </Svg>
      );
    case 'scales':
      return (
        <Svg width={42} height={42} viewBox="0 0 42 42">
          <Defs>
            <RadialGradient id="scalesGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#C084FC" stopOpacity="0.25" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="21" cy="21" r="20" fill="url(#scalesGlow)" />
          <Line x1="21" y1="7" x2="21" y2="34" stroke="#F6D58E" strokeWidth="1.9" strokeLinecap="round" />
          <Circle cx="21" cy="7" r="2.1" fill="#FDE68A" />
          <Path d="M13 34 H29 L27 36 H15 Z" fill="#E6C27A" />
          <Path d="M8.5 13 Q21 10.5 33.5 13" stroke="#FEF08A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <Path d="M9.5 13 L6 23 L13 23 Z" stroke="#E6C27A" strokeWidth="1.1" fill="none" />
          <Path d="M5.5 23 C6.5 26.8, 12.5 26.8, 13.5 23 Z" stroke="#FDE68A" strokeWidth="1.35" fill="rgba(230, 194, 122, 0.28)" />
          <Path d="M32.5 13 L29 23 L36 23 Z" stroke="#E6C27A" strokeWidth="1.1" fill="none" />
          <Path d="M28.5 23 C29.5 26.8, 35.5 26.8, 36.5 23 Z" stroke="#FDE68A" strokeWidth="1.35" fill="rgba(230, 194, 122, 0.28)" />
        </Svg>
      );
    case 'flame':
      return (
        <Svg width={42} height={42} viewBox="0 0 42 42">
          <Defs>
            <RadialGradient id="flameAura" cx="50%" cy="55%" r="50%">
              <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.48" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="flameGlow" cx="50%" cy="64%" r="52%">
              <Stop offset="0%" stopColor="#FEF3C7" />
              <Stop offset="45%" stopColor="#FBBF24" />
              <Stop offset="85%" stopColor="#EA580C" />
              <Stop offset="100%" stopColor="#C2410C" />
            </RadialGradient>
          </Defs>
          <Circle cx="21" cy="22" r="20" fill="url(#flameAura)" />
          <Path
            d="M21 5.5 C25 12, 32 16.5, 31 25.5 C30.3 31.5, 26 35.5, 21 35.5 C15.5 35.5, 11 31.5, 11 25.5 C11 19.5, 15.5 16, 17 12 C18 15, 19.8 16.2, 21 5.5 Z"
            fill="url(#flameGlow)"
            stroke="#FDE68A"
            strokeWidth="1"
          />
          <Path
            d="M21 18.5 C23.5 22, 25.5 24.5, 24.8 28.5 C24.2 31.4, 22.7 33, 21 33 C19 33, 17.2 31, 17.2 28 C17.2 25.5, 19 23, 21 18.5 Z"
            fill="#FEF9C3"
            fillOpacity="0.92"
          />
        </Svg>
      );
  }
};

export const StarterWatermarkIcon: React.FC<{ kind: StarterWatermarkKind }> = ({ kind }) => {
  switch (kind) {
    case 'chariot':
      return (
        <Svg width={70} height={58} viewBox="0 0 70 58">
          <Defs>
            <RadialGradient id="wmChariot" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#E6C27A" stopOpacity="0.22" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="35" cy="29" r="28" fill="url(#wmChariot)" />
          <G stroke="#F6D58E" strokeWidth="1.25" fill="none" opacity="0.68">
            <Path d="M18 13 Q30 5 42 13 L40 27 L20 27 Z" fill="rgba(230, 194, 122, 0.14)" />
            <Line x1="30" y1="8" x2="30" y2="2" />
            <Path d="M30 2 L40 5.5 L30 8" fill="rgba(230, 194, 122, 0.42)" />
            <Path d="M15 27 L44 27 L46 36 L13 36 Z" fill="rgba(230, 194, 122, 0.1)" />
            <Circle cx="28" cy="41" r="10.5" />
            <Circle cx="28" cy="41" r="3" />
            <Line x1="17.5" y1="41" x2="38.5" y2="41" />
            <Line x1="28" y1="30.5" x2="28" y2="51.5" />
            <Line x1="20.6" y1="33.6" x2="35.4" y2="48.4" />
            <Line x1="35.4" y1="33.6" x2="20.6" y2="48.4" />
            {/* Twin War Horses Silhouette */}
            <Path d="M44 33 L55 30 L61 20 L65 23 L60 32 L62 45 M52 33 L53 45 M56 32 L67 24" strokeLinecap="round" />
          </G>
        </Svg>
      );
    case 'lotus':
      return (
        <Svg width={66} height={54} viewBox="0 0 66 54">
          <Defs>
            <RadialGradient id="wmLotus" cx="50%" cy="55%" r="50%">
              <Stop offset="0%" stopColor="#FDE68A" stopOpacity="0.24" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="33" cy="28" r="26" fill="url(#wmLotus)" />
          <G stroke="#F8E7BF" strokeWidth="1.25" fill="rgba(230, 194, 122, 0.14)" opacity="0.72">
            <Path d="M33 8 C39 17, 39 29, 33 37 C27 29, 27 17, 33 8 Z" />
            <Path d="M33 37 C23 31, 18 22, 19 13 C26 16, 30 24, 33 37 Z" />
            <Path d="M33 37 C43 31, 48 22, 47 13 C40 16, 36 24, 33 37 Z" />
            <Path d="M33 37 C19 37, 10 31, 8 22 C16 22, 24 27, 33 37 Z" />
            <Path d="M33 37 C47 37, 56 31, 58 22 C50 22, 42 27, 33 37 Z" />
            <Path d="M14 42 Q33 47 52 42" fill="none" strokeLinecap="round" />
            <Path d="M21 46 Q33 49 45 46" fill="none" strokeLinecap="round" strokeOpacity="0.6" />
          </G>
        </Svg>
      );
    case 'wheel':
      return (
        <Svg width={62} height={60} viewBox="0 0 60 60">
          <Defs>
            <RadialGradient id="wmWheel" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#E6C27A" stopOpacity="0.24" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="30" cy="30" r="28" fill="url(#wmWheel)" />
          <G stroke="#F6D58E" strokeWidth="1.25" fill="none" opacity="0.7">
            <Circle cx="30" cy="30" r="21" />
            <Circle cx="30" cy="30" r="16.8" strokeOpacity="0.75" />
            <Circle cx="30" cy="30" r="5" fill="rgba(230, 194, 122, 0.28)" />
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              return (
                <G key={`sp-${i}`}>
                  <Line
                    x1={30 + Math.cos(angle) * 5}
                    y1={30 + Math.sin(angle) * 5}
                    x2={30 + Math.cos(angle) * 21}
                    y2={30 + Math.sin(angle) * 21}
                  />
                  <Circle
                    cx={30 + Math.cos(angle) * 23}
                    cy={30 + Math.sin(angle) * 23}
                    r="1.1"
                    fill="#FDE68A"
                    stroke="none"
                  />
                </G>
              );
            })}
          </G>
        </Svg>
      );
    case 'meditate':
      return (
        <Svg width={62} height={58} viewBox="0 0 60 58">
          <Defs>
            <RadialGradient id="wmMeditate" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.28" />
              <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="30" cy="29" r="27" fill="url(#wmMeditate)" />
          <G stroke="#F6D58E" strokeWidth="1.35" fill="rgba(230, 194, 122, 0.14)" opacity="0.75">
            <Circle cx="30" cy="14" r="5.2" />
            <Path d="M21 31 C22 23, 26 20, 30 20 C34 20, 38 23, 39 31 L48 39 C51 42, 48 45.5, 43 44 L30 41 L17 44 C12 45.5, 9 42, 12 39 Z" />
            <Circle cx="30" cy="28" r="19" strokeOpacity="0.35" fill="none" strokeDasharray="2.5 3.5" />
            <Circle cx="30" cy="28" r="23" strokeOpacity="0.2" fill="none" />
          </G>
        </Svg>
      );
  }
};

export const OrnateInputCrest: React.FC = () => (
  <Svg width={96} height={18} viewBox="0 0 96 18">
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

export const PeacockFluteSendIcon: React.FC<{ disabled?: boolean }> = ({ disabled = false }) => (
  <Svg width={56} height={40} viewBox="0 0 56 40" opacity={disabled ? 0.72 : 1}>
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
    {/* Rich Emerald-Sapphire Peacock Feather */}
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
    {/* Gleaming Golden Bansuri Flute & Luminous Arrow Spark */}
    <G transform="rotate(-24 34 22)">
      <Rect x="11" y="21.5" width="34" height="4.4" rx="2.2" fill="url(#sendFluteGrad)" />
      <Circle cx="22" cy="23.7" r="1.05" fill="#0B1021" />
      <Circle cx="27.5" cy="23.7" r="1.05" fill="#0B1021" />
      <Circle cx="33" cy="23.7" r="1.05" fill="#0B1021" />
      <Path d="M41 17.5 L51 23.7 L41 29.9 L43.8 23.7 Z" fill="#FEF08A" />
    </G>
  </Svg>
);

const styles = StyleSheet.create({
  mandalaWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
