import React from 'react';
import { StyleSheet, View } from 'react-native';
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
    <Svg width={42} height={42} viewBox="0 0 44 44">
      <Defs>
        <RadialGradient id="menuGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#E6C27A" stopOpacity="0.22" />
          <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Circle cx="22" cy="22" r="20" fill="url(#menuGlow)" />
      {/* Scalloped Outer Mandala Ring */}
      <Circle cx="22" cy="22" r="18.5" stroke="#E6C27A" strokeWidth="1" strokeOpacity="0.7" fill="rgba(11, 16, 33, 0.82)" />
      <Circle cx="22" cy="22" r="15.2" stroke="#B8863B" strokeWidth="0.75" strokeOpacity="0.75" fill="none" />
      {Array.from({ length: 12 }).map((_, idx) => (
        <Path
          key={idx}
          d="M22 2.5 C23.5 4.5, 23.5 5.8, 22 7 C20.5 5.8, 20.5 4.5, 22 2.5 Z"
          fill="#E6C27A"
          fillOpacity="0.55"
          transform={`rotate(${idx * 30} 22 22)`}
        />
      ))}
      {isBack ? (
        <Path
          d="M25.5 16 L19 22 L25.5 28 M19.5 22 L28 22"
          stroke="#F8EAD0"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ) : (
        <G stroke="#F8EAD0" strokeWidth="1.9" strokeLinecap="round">
          <Line x1="15.5" y1="17.5" x2="28.5" y2="17.5" />
          <Line x1="15.5" y1="22" x2="28.5" y2="22" />
          <Line x1="15.5" y1="26.5" x2="28.5" y2="26.5" />
        </G>
      )}
    </Svg>
  </View>
);

export const OrnatePlusIcon: React.FC = () => (
  <Svg width={36} height={36} viewBox="0 0 36 36">
    <Circle cx="18" cy="18" r="16.5" fill="rgba(19, 25, 48, 0.9)" stroke="#E6C27A" strokeWidth="1" strokeOpacity="0.55" />
    <Circle cx="18" cy="18" r="13.5" fill="none" stroke="#B8863B" strokeWidth="0.6" strokeOpacity="0.45" />
    <Line x1="18" y1="12" x2="18" y2="24" stroke="#E6C27A" strokeWidth="1.9" strokeLinecap="round" />
    <Line x1="12" y1="18" x2="24" y2="18" stroke="#E6C27A" strokeWidth="1.9" strokeLinecap="round" />
  </Svg>
);

export const KrishnaPeacockHalo: React.FC<{ size?: number; children: React.ReactNode }> = ({
  size = 94,
  children,
}) => {
  const haloSize = size + 58;
  const center = haloSize / 2;
  const featherRadius = size / 2 + 16;

  return (
    <View style={{ width: haloSize, height: haloSize, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={haloSize} height={haloSize} viewBox={`0 0 ${haloSize} ${haloSize}`} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="krishnaHaloGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FDE68A" stopOpacity="0.48" />
            <Stop offset="55%" stopColor="#D4AF37" stopOpacity="0.22" />
            <Stop offset="82%" stopColor="#6D4AFF" stopOpacity="0.10" />
            <Stop offset="100%" stopColor="#0B1021" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* Radiant Celestial Halo */}
        <Circle cx={center} cy={center} r={center - 2} fill="url(#krishnaHaloGlow)" />

        {/* Peacock-Feather Crown Ring (12 feathers) */}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = i * 30;
          const fy = center - featherRadius;
          return (
            <G key={`pf-${i}`} transform={`rotate(${angle} ${center} ${center})`}>
              {/* Golden Feather Plume */}
              <Path
                d={`M${center} ${fy - 12} C${center + 9} ${fy - 4}, ${center + 9} ${fy + 8}, ${center} ${fy + 13} C${center - 9} ${fy + 8}, ${center - 9} ${fy - 4}, ${center} ${fy - 12} Z`}
                fill="rgba(230, 194, 122, 0.24)"
                stroke="#E6C27A"
                strokeWidth="0.9"
              />
              {/* Emerald Eye */}
              <Ellipse cx={center} cy={fy - 1} rx="4.2" ry="5.6" fill="#0F766E" stroke="#E6C27A" strokeWidth="0.7" />
              {/* Sapphire Core */}
              <Ellipse cx={center} cy={fy - 0.5} rx="2.3" ry="3.2" fill="#1E3A8A" />
              <Circle cx={center} cy={fy - 1.5} r="0.9" fill="#FDE68A" />
            </G>
          );
        })}

        {/* Double Gold Portrait Frame */}
        <Circle cx={center} cy={center} r={size / 2 + 5} stroke="#E6C27A" strokeWidth="1.5" fill="none" />
        <Circle cx={center} cy={center} r={size / 2 + 2} stroke="#FDE68A" strokeWidth="0.8" strokeOpacity="0.7" fill="none" />
      </Svg>

      {/* Portrait */}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          borderWidth: 1.5,
          borderColor: '#E6C27A',
          backgroundColor: '#121936',
        }}
      >
        {children}
      </View>

      {/* Delicate Golden Flute Accent */}
      <Svg
        width={size + 26}
        height={22}
        viewBox="0 0 120 22"
        style={{ position: 'absolute', bottom: (haloSize - size) / 2 - 9 }}
      >
        <Defs>
          <SvgLinearGradient id="fluteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#B8863B" />
            <Stop offset="50%" stopColor="#FDE68A" />
            <Stop offset="100%" stopColor="#D4AF37" />
          </SvgLinearGradient>
        </Defs>
        <G transform="rotate(-7 60 11)">
          <Rect x="8" y="9" width="102" height="4.2" rx="2.1" fill="url(#fluteGrad)" />
          <Circle cx="36" cy="11.1" r="1" fill="#1E1B4B" />
          <Circle cx="46" cy="11.1" r="1" fill="#1E1B4B" />
          <Circle cx="56" cy="11.1" r="1" fill="#1E1B4B" />
          <Circle cx="66" cy="11.1" r="1" fill="#1E1B4B" />
          <Circle cx="76" cy="11.1" r="1" fill="#1E1B4B" />
          <Circle cx="86" cy="11.1" r="1" fill="#1E1B4B" />
        </G>
      </Svg>
    </View>
  );
};

export type StarterLeftKind = 'bow' | 'dove' | 'scales' | 'flame';
export type StarterWatermarkKind = 'chariot' | 'lotus' | 'wheel' | 'meditate';

export const StarterLeftIcon: React.FC<{ kind: StarterLeftKind }> = ({ kind }) => {
  switch (kind) {
    case 'bow':
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Path d="M10 6 C22 10, 22 26, 10 30" stroke="#E6C27A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <Line x1="10" y1="6" x2="10" y2="30" stroke="#E6C27A" strokeWidth="0.9" strokeOpacity="0.65" />
          <Line x1="6" y1="18" x2="29" y2="18" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
          <Path d="M25 14.5 L30 18 L25 21.5" stroke="#FDE68A" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M7 15.5 L10 18 L7 20.5" stroke="#E6C27A" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </Svg>
      );
    case 'dove':
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Path
            d="M8 22 C11 19, 13 13, 19 10 C18 14, 20 16, 25 15 C27 14.5, 29 15.5, 28 17.5 C25 19, 23 21.5, 20 23.5 C16 26, 11 26, 7 25 Z"
            stroke="#E6C27A"
            strokeWidth="1.5"
            fill="rgba(230, 194, 122, 0.14)"
            strokeLinejoin="round"
          />
          <Path d="M13 17 C11 12, 13 8, 17 7 C17 11, 16 14, 15 16" stroke="#FDE68A" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          <Circle cx="26.5" cy="16.2" r="0.8" fill="#FDE68A" />
        </Svg>
      );
    case 'scales':
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Line x1="18" y1="6" x2="18" y2="29" stroke="#E6C27A" strokeWidth="1.7" strokeLinecap="round" />
          <Line x1="12" y1="29" x2="24" y2="29" stroke="#E6C27A" strokeWidth="1.8" strokeLinecap="round" />
          <Line x1="8" y1="11" x2="28" y2="11" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
          <Path d="M8 11 L5 20 L11 20 Z" stroke="#E6C27A" strokeWidth="1.1" fill="none" />
          <Path d="M5 20 C5.5 23, 10.5 23, 11 20 Z" stroke="#E6C27A" strokeWidth="1.3" fill="rgba(230, 194, 122, 0.2)" />
          <Path d="M28 11 L25 20 L31 20 Z" stroke="#E6C27A" strokeWidth="1.1" fill="none" />
          <Path d="M25 20 C25.5 23, 30.5 23, 31 20 Z" stroke="#E6C27A" strokeWidth="1.3" fill="rgba(230, 194, 122, 0.2)" />
        </Svg>
      );
    case 'flame':
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Defs>
            <RadialGradient id="flameGlow" cx="50%" cy="62%" r="50%">
              <Stop offset="0%" stopColor="#FDE68A" />
              <Stop offset="55%" stopColor="#F59E0B" />
              <Stop offset="100%" stopColor="#EA580C" stopOpacity="0.85" />
            </RadialGradient>
          </Defs>
          <Path
            d="M18 5 C21 10, 27 14, 26 22 C25.5 27, 22 30.5, 18 30.5 C13.5 30.5, 10 27, 10 22 C10 17, 13.5 14, 15 11 C15.5 13.5, 17 14.5, 18 5 Z"
            fill="url(#flameGlow)"
            stroke="#FDE68A"
            strokeWidth="0.9"
          />
          <Path
            d="M18 17 C20 20, 21.5 22, 21 25 C20.5 27.2, 19.3 28.5, 18 28.5 C16.5 28.5, 15 27, 15 24.5 C15 22.5, 16.5 20.5, 18 17 Z"
            fill="#FEF3C7"
            fillOpacity="0.85"
          />
        </Svg>
      );
  }
};

export const StarterWatermarkIcon: React.FC<{ kind: StarterWatermarkKind }> = ({ kind }) => {
  switch (kind) {
    case 'chariot':
      return (
        <Svg width={52} height={46} viewBox="0 0 56 48">
          <G stroke="#E6C27A" strokeWidth="1.2" fill="none" opacity="0.52">
            {/* Chariot Canopy & Body */}
            <Path d="M18 10 Q28 4 38 10 L36 22 L20 22 Z" fill="rgba(230, 194, 122, 0.1)" />
            <Line x1="28" y1="6" x2="28" y2="2" />
            <Path d="M28 2 L35 5 L28 7" fill="rgba(230, 194, 122, 0.35)" />
            <Path d="M16 22 L40 22 L42 30 L14 30 Z" />
            {/* Wheel */}
            <Circle cx="27" cy="34" r="9" />
            <Circle cx="27" cy="34" r="2.5" />
            <Line x1="18" y1="34" x2="36" y2="34" />
            <Line x1="27" y1="25" x2="27" y2="43" />
            <Line x1="20.6" y1="27.6" x2="33.4" y2="40.4" />
            <Line x1="33.4" y1="27.6" x2="20.6" y2="40.4" />
            {/* Horses Silhouette */}
            <Path d="M40 27 L48 25 L52 19 L54 21 L51 27 L52 36 M46 27 L46 36" strokeLinecap="round" />
          </G>
        </Svg>
      );
    case 'lotus':
      return (
        <Svg width={48} height={44} viewBox="0 0 48 44">
          <G stroke="#E6C27A" strokeWidth="1.2" fill="rgba(230, 194, 122, 0.1)" opacity="0.58">
            <Path d="M24 8 C29 15, 29 24, 24 30 C19 24, 19 15, 24 8 Z" />
            <Path d="M24 30 C16 26, 12 19, 13 12 C18 14, 22 20, 24 30 Z" />
            <Path d="M24 30 C32 26, 36 19, 35 12 C30 14, 26 20, 24 30 Z" />
            <Path d="M24 30 C14 30, 7 25, 6 19 C12 19, 18 23, 24 30 Z" />
            <Path d="M24 30 C34 30, 41 25, 42 19 C36 19, 30 23, 24 30 Z" />
            <Path d="M12 33 Q24 37 36 33" fill="none" strokeLinecap="round" />
          </G>
        </Svg>
      );
    case 'wheel':
      return (
        <Svg width={46} height={46} viewBox="0 0 48 48">
          <G stroke="#E6C27A" strokeWidth="1.2" fill="none" opacity="0.54">
            <Circle cx="24" cy="24" r="17" />
            <Circle cx="24" cy="24" r="13.5" strokeOpacity="0.65" />
            <Circle cx="24" cy="24" r="4" fill="rgba(230, 194, 122, 0.25)" />
            {Array.from({ length: 8 }).map((_, i) => {
              const angle = (i * 45 * Math.PI) / 180;
              return (
                <Line
                  key={`sp-${i}`}
                  x1={24 + Math.cos(angle) * 4}
                  y1={24 + Math.sin(angle) * 4}
                  x2={24 + Math.cos(angle) * 17}
                  y2={24 + Math.sin(angle) * 17}
                />
              );
            })}
          </G>
        </Svg>
      );
    case 'meditate':
      return (
        <Svg width={46} height={46} viewBox="0 0 48 48">
          <G stroke="#E6C27A" strokeWidth="1.3" fill="rgba(230, 194, 122, 0.10)" opacity="0.58">
            <Circle cx="24" cy="13" r="4.2" />
            <Path d="M17 26 C18 20, 21 18, 24 18 C27 18, 30 20, 31 26 L37 31 C39 33, 37 36, 33 35 L24 33 L15 35 C11 36, 9 33, 11 31 Z" />
            <Circle cx="24" cy="22" r="15" strokeOpacity="0.25" fill="none" strokeDasharray="2 3" />
          </G>
        </Svg>
      );
  }
};

export const OrnateInputCrest: React.FC = () => (
  <Svg width={56} height={14} viewBox="0 0 56 14">
    <Path
      d="M4 12 Q18 12 22 6 Q25 1 28 1 Q31 1 34 6 Q38 12 52 12"
      stroke="#E6C27A"
      strokeWidth="1.2"
      fill="#10172D"
    />
    <Circle cx="28" cy="6.5" r="2.2" fill="#E6C27A" />
    <Circle cx="21" cy="8.5" r="1.2" fill="#B8863B" />
    <Circle cx="35" cy="8.5" r="1.2" fill="#B8863B" />
  </Svg>
);

export const PeacockFluteSendIcon: React.FC<{ disabled?: boolean }> = ({ disabled = false }) => (
  <Svg width={44} height={36} viewBox="0 0 48 40" opacity={disabled ? 0.52 : 1}>
    <Defs>
      <SvgLinearGradient id="sendFluteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <Stop offset="0%" stopColor="#B8863B" />
        <Stop offset="50%" stopColor="#FDE68A" />
        <Stop offset="100%" stopColor="#E6C27A" />
      </SvgLinearGradient>
    </Defs>
    {/* Peacock Feather */}
    <G transform="rotate(-14 20 20)">
      <Path
        d="M8 20 C11 10, 23 8, 29 18 C25 28, 12 29, 8 20 Z"
        fill="#0F766E"
        fillOpacity="0.85"
        stroke="#5EEAD4"
        strokeWidth="0.9"
      />
      <Ellipse cx="18" cy="18.5" rx="4.5" ry="5.5" fill="#1D4ED8" stroke="#E6C27A" strokeWidth="0.9" />
      <Circle cx="18" cy="18.5" r="2.2" fill="#0B1021" />
      <Circle cx="17.2" cy="17.5" r="0.8" fill="#FDE68A" />
    </G>
    {/* Golden Flute & Forward Arrow Spark */}
    <G transform="rotate(-24 27 22)">
      <Rect x="10" y="21" width="32" height="3.8" rx="1.9" fill="url(#sendFluteGrad)" />
      <Circle cx="20" cy="22.9" r="0.9" fill="#0B1021" />
      <Circle cx="25" cy="22.9" r="0.9" fill="#0B1021" />
      <Circle cx="30" cy="22.9" r="0.9" fill="#0B1021" />
      <Path d="M38 18 L45 22.9 L38 27.8 Z" fill="#FDE68A" />
    </G>
  </Svg>
);

const styles = StyleSheet.create({
  mandalaWrap: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
