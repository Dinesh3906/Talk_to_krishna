import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { darkTheme } from '../../theme/colors';
import { useSanctuaryLayout } from '../../theme/responsive';
import {
  OrnateInputCrest,
  PeacockFluteSendIcon,
  StarterLeftIcon,
  StarterLeftKind,
  StarterWatermarkIcon,
  StarterWatermarkKind,
} from './SacredIcons';

export interface StarterPromptConfig {
  title: string;
  prompt: string;
  leftIcon: StarterLeftKind;
  watermark: StarterWatermarkKind;
  gradient: [string, string, string];
  borderGradient: [string, string, string];
}

export const SACRED_STARTER_PROMPTS: StarterPromptConfig[] = [
  {
    title: 'The Battlefield of Mind',
    prompt: "Tell me about Arjuna's dilemma at Kurukshetra and how Krishna guided him.",
    leftIcon: 'bow',
    watermark: 'chariot',
    gradient: ['rgba(94, 54, 30, 0.72)', 'rgba(18, 22, 46, 0.88)', 'rgba(84, 52, 26, 0.68)'],
    borderGradient: ['rgba(248, 218, 146, 0.78)', 'rgba(184, 134, 59, 0.28)', 'rgba(240, 200, 120, 0.72)'],
  },
  {
    title: 'Detachment & Peace',
    prompt: 'How do I let go of grief, past pain, and attachment to outcomes?',
    leftIcon: 'dove',
    watermark: 'lotus',
    gradient: ['rgba(36, 56, 80, 0.72)', 'rgba(14, 21, 44, 0.90)', 'rgba(42, 62, 82, 0.68)'],
    borderGradient: ['rgba(230, 194, 122, 0.68)', 'rgba(148, 163, 184, 0.25)', 'rgba(230, 194, 122, 0.65)'],
  },
  {
    title: 'Right Action & Duty',
    prompt: 'How do I know my true Dharma when every choice feels difficult?',
    leftIcon: 'scales',
    watermark: 'wheel',
    gradient: ['rgba(78, 40, 128, 0.70)', 'rgba(18, 20, 50, 0.90)', 'rgba(66, 36, 108, 0.68)'],
    borderGradient: ['rgba(240, 204, 130, 0.72)', 'rgba(139, 92, 246, 0.34)', 'rgba(230, 194, 122, 0.72)'],
  },
  {
    title: 'Mastering the Senses',
    prompt: 'How can I control anger, restlessness, and mental turbulence?',
    leftIcon: 'flame',
    watermark: 'meditate',
    gradient: ['rgba(98, 48, 22, 0.72)', 'rgba(18, 20, 44, 0.90)', 'rgba(78, 44, 24, 0.68)'],
    borderGradient: ['rgba(251, 191, 36, 0.74)', 'rgba(184, 134, 59, 0.30)', 'rgba(246, 210, 132, 0.70)'],
  },
];

interface StarterPromptCardProps {
  starter: StarterPromptConfig;
  index: number;
  onPress: () => void;
  cardWidth?: number;
}

export const StarterPromptCard: React.FC<StarterPromptCardProps> = ({
  starter,
  index,
  onPress,
  cardWidth,
}) => {
  const layout = useSanctuaryLayout();
  const entrance = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 460,
      delay: 90 + index * 75,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [entrance, index]);

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.972,
      speed: 28,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      speed: 22,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  };

  const translateY = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });

  const rightPad = Math.round(layout.starterWatermarkSize * 1.02) + 4;

  return (
    <Animated.View
      style={[
        cardWidth ? { width: cardWidth } : { width: '100%' },
        {
          opacity: entrance,
          transform: [{ translateY }, { scale: pressScale }],
        },
      ]}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.92}
      >
        <LinearGradient
          colors={starter.borderGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardGoldRim}
        >
          <LinearGradient
            colors={starter.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.starterCard,
              {
                minHeight: layout.starterCardMinHeight,
                paddingVertical: layout.starterCardPadV,
                paddingHorizontal: layout.starterCardPadH,
                gap: layout.isCompact ? 10 : 12,
              },
            ]}
          >
            {/* Subtle Cosmic Dust Speckle Layer */}
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 340 84"
              preserveAspectRatio="none"
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            >
              <Circle cx="48" cy="18" r="0.9" fill="#FDE68A" opacity="0.4" />
              <Circle cx="122" cy="14" r="0.7" fill="#FAF0DA" opacity="0.3" />
              <Circle cx="195" cy="68" r="0.9" fill="#FDE68A" opacity="0.35" />
              <Circle cx="268" cy="20" r="1.0" fill="#FEF08A" opacity="0.45" />
              <Circle cx="308" cy="64" r="0.8" fill="#FDE68A" opacity="0.35" />
            </Svg>

            <View
              style={[
                styles.starterLeftIconWrap,
                {
                  width: layout.starterLeftIconSize,
                  height: layout.starterLeftIconSize,
                },
              ]}
            >
              <StarterLeftIcon kind={starter.leftIcon} size={layout.starterLeftIconSize} />
            </View>

            <View style={[styles.starterTextContainer, { paddingRight: rightPad }]}>
              <Text
                style={[styles.starterTitle, { fontSize: layout.starterTitleSize }]}
                numberOfLines={1}
              >
                {starter.title}
              </Text>
              <Text
                style={[
                  styles.starterPrompt,
                  {
                    fontSize: layout.starterPromptSize,
                    lineHeight: layout.starterPromptLineHeight,
                  },
                ]}
                numberOfLines={2}
              >
                {starter.prompt}
              </Text>
            </View>

            <View
              style={[
                styles.starterWatermark,
                { right: layout.isCompact ? 6 : 8 },
              ]}
              pointerEvents="none"
            >
              <StarterWatermarkIcon
                kind={starter.watermark}
                size={layout.starterWatermarkSize}
              />
            </View>
          </LinearGradient>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

interface SanctuaryInputBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  isStreaming: boolean;
  placeholder?: string;
  keyboardOpen?: boolean;
}

export const SanctuaryInputBar: React.FC<SanctuaryInputBarProps> = ({
  value,
  onChangeText,
  onSend,
  isStreaming,
  placeholder = 'Ask Krishna for guidance...',
  keyboardOpen = false,
}) => {
  const insets = useSafeAreaInsets();
  const layout = useSanctuaryLayout();
  const [focused, setFocused] = useState(false);
  const sendScale = useRef(new Animated.Value(1)).current;
  const hasText = value.trim().length > 0;

  useEffect(() => {
    if (hasText) {
      Animated.sequence([
        Animated.spring(sendScale, { toValue: 1.1, speed: 24, bounciness: 7, useNativeDriver: true }),
        Animated.spring(sendScale, { toValue: 1, speed: 18, bounciness: 5, useNativeDriver: true }),
      ]).start();
    }
  }, [hasText, sendScale]);

  const bottomPad = keyboardOpen
    ? 8
    : Math.max(insets.bottom, layout.isTablet ? 14 : 10);

  return (
    <View
      style={[
        styles.consoleOuter,
        {
          paddingBottom: bottomPad,
          paddingHorizontal: layout.isTablet ? layout.horizontalPadding : layout.isCompact ? 10 : 12,
          paddingTop: layout.isCompact ? 9 : 11,
        },
      ]}
    >
      {/* Beveled Top Gold Molding & Integrated Lotus Finial Crest */}
      <LinearGradient
        colors={['rgba(184, 134, 59, 0.35)', 'rgba(248, 222, 152, 0.86)', 'rgba(184, 134, 59, 0.35)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topMolding}
      />
      <View style={styles.crestAnchor} pointerEvents="none">
        <OrnateInputCrest width={layout.isTablet ? 112 : 96} />
      </View>

      <LinearGradient
        colors={
          focused
            ? ['rgba(248, 222, 152, 0.88)', 'rgba(212, 175, 55, 0.48)', 'rgba(248, 222, 152, 0.88)']
            : ['rgba(230, 194, 122, 0.58)', 'rgba(184, 134, 59, 0.28)', 'rgba(230, 194, 122, 0.58)']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.inputGoldFrame,
          {
            width: '100%',
            maxWidth: layout.inputMaxWidth,
            alignSelf: 'center',
          },
        ]}
      >
        <LinearGradient
          colors={['rgba(16, 22, 46, 0.96)', 'rgba(9, 14, 30, 0.98)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.inputWrapper, { minHeight: layout.inputMinHeight }]}
        >
          <TextInput
            style={[styles.textInput, { fontSize: layout.inputFontSize }]}
            placeholder={placeholder}
            placeholderTextColor="rgba(226, 232, 240, 0.56)"
            value={value}
            onChangeText={onChangeText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            multiline
            maxLength={500}
            editable={!isStreaming}
          />
          <View style={styles.sendColumn}>
            {value.length > 0 && <Text style={styles.characterCounter}>{value.length}/500</Text>}
            <Animated.View style={{ transform: [{ scale: sendScale }] }}>
              <TouchableOpacity
                style={styles.sendButton}
                onPress={onSend}
                disabled={!hasText || isStreaming}
                activeOpacity={0.82}
                accessibilityLabel="Send message"
              >
                {isStreaming ? (
                  <ActivityIndicator size="small" color={darkTheme.primary} />
                ) : (
                  <PeacockFluteSendIcon
                    disabled={!hasText}
                    height={layout.isCompact ? 36 : 40}
                  />
                )}
              </TouchableOpacity>
            </Animated.View>
          </View>
        </LinearGradient>
      </LinearGradient>
    </View>
  );
};

export const AnimatedMessageRow: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [anim]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [10, 0],
  });

  return (
    <Animated.View style={{ opacity: anim, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
};

export const KrishnaThinkingIndicator: React.FC = () => {
  const dot1 = useRef(new Animated.Value(0.35)).current;
  const dot2 = useRef(new Animated.Value(0.35)).current;
  const dot3 = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const pulse = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 420, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.35, duration: 420, useNativeDriver: true }),
        ]),
      );

    const a1 = pulse(dot1, 0);
    const a2 = pulse(dot2, 160);
    const a3 = pulse(dot3, 320);
    a1.start();
    a2.start();
    a3.start();

    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [dot1, dot2, dot3]);

  return (
    <View style={styles.thinkingRow}>
      <Animated.View style={[styles.thinkingDot, { opacity: dot1 }]} />
      <Animated.View style={[styles.thinkingDot, { opacity: dot2 }]} />
      <Animated.View style={[styles.thinkingDot, { opacity: dot3 }]} />
      <Text style={styles.thinkingText}>Krishna is reflecting...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  cardGoldRim: {
    borderRadius: 15,
    padding: 1.15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.42,
    shadowRadius: 12,
    elevation: 5,
  },
  starterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 0.6,
    borderColor: 'rgba(248, 222, 152, 0.16)',
  },
  starterLeftIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  starterTextContainer: {
    flex: 1,
  },
  starterTitle: {
    color: '#FAF0D6',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '700',
    marginBottom: 3,
    letterSpacing: 0.2,
  },
  starterPrompt: {
    color: 'rgba(232, 238, 248, 0.88)',
  },
  starterWatermark: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  consoleOuter: {
    backgroundColor: '#070B18',
    position: 'relative',
  },
  topMolding: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
  },
  crestAnchor: {
    position: 'absolute',
    top: -9,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 5,
  },
  inputGoldFrame: {
    borderRadius: 16,
    padding: 1.1,
    shadowColor: '#E6C27A',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 5,
  },
  textInput: {
    flex: 1,
    color: '#FAF0D6',
    maxHeight: 110,
    paddingTop: 6,
    paddingBottom: 6,
    marginRight: 6,
  },
  sendColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  characterCounter: {
    color: darkTheme.textMuted,
    fontSize: 9,
    fontWeight: '600',
  },
  sendButton: {
    minWidth: 50,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  thinkingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: darkTheme.primary,
  },
  thinkingText: {
    color: darkTheme.primary,
    fontSize: 12,
    fontStyle: 'italic',
    marginLeft: 4,
  },
});
