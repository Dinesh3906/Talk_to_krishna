import { useEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, Platform, StatusBar, useWindowDimensions } from 'react-native';

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * Computes exact bottom overlap (in dp) when the software keyboard is open on Android,
 * accounting for edge-to-edge windows (where `e.endCoordinates.height` can omit system bar insets)
 * as well as legacy `adjustResize` windows (where the OS shrinks `containerHeight`).
 */
export function useAndroidKeyboardOverlap(containerHeight: number): number {
  const [overlap, setOverlap] = useState(0);
  const idleHeightRef = useRef(0);
  const latestHeightRef = useRef(containerHeight);
  const isKbOpenRef = useRef(false);

  latestHeightRef.current = containerHeight;
  if (!isKbOpenRef.current && containerHeight > 0) {
    idleHeightRef.current = containerHeight;
  }

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      isKbOpenRef.current = true;
      const screenH = Dimensions.get('screen').height;
      const kbTop = e.endCoordinates?.screenY;
      const rawKbHeight = e.endCoordinates?.height ?? 0;
      const idleH = idleHeightRef.current || latestHeightRef.current || screenH;

      // Wait briefly so any native adjustResize layout pass updates latestHeightRef
      setTimeout(() => {
        const resizedByOS =
          idleH > 0 && latestHeightRef.current > 0
            ? Math.max(0, idleH - latestHeightRef.current)
            : 0;

        // If container fills the full screen (edge-to-edge), its bottom is `screenH`;
        // otherwise approximate its bottom below status bar.
        const isFullScreenEdgeToEdge = idleH >= screenH - 2;
        const appBottomScreenY = isFullScreenEdgeToEdge
          ? screenH
          : Math.min(screenH, idleH + (StatusBar.currentHeight ?? 0));

        const kbOverlapFromTop =
          typeof kbTop === 'number' && kbTop > 0
            ? Math.max(0, appBottomScreenY - kbTop)
            : rawKbHeight;

        const effectiveKb = Math.max(rawKbHeight, kbOverlapFromTop);
        setOverlap(Math.max(0, Math.round(effectiveKb - resizedByOS)));
      }, 50);
    });

    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      isKbOpenRef.current = false;
      setOverlap(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return overlap;
}

export interface SanctuaryLayout {
  width: number;
  height: number;
  shortestSide: number;
  isCompact: boolean;
  isShortHeight: boolean;
  isTablet: boolean;
  isLargeTablet: boolean;
  isLandscape: boolean;
  useTwoColumnStarters: boolean;
  contentMaxWidth: number;
  horizontalPadding: number;
  topBarPaddingH: number;
  heroSize: number;
  splashHeroSize: number;
  onboardingHeroSize: number;
  loginHeroSize: number;
  welcomeTitleSize: number;
  welcomeSubtitleSize: number;
  welcomeSubtitleMaxWidth: number;
  starterTitleSize: number;
  starterPromptSize: number;
  starterPromptLineHeight: number;
  starterCardMinHeight: number;
  starterCardPadV: number;
  starterCardPadH: number;
  starterGap: number;
  starterLeftIconSize: number;
  starterWatermarkSize: number;
  menuIconSize: number;
  plusIconSize: number;
  inputMaxWidth: number;
  inputMinHeight: number;
  inputFontSize: number;
  bubbleMaxWidthPercent: `${number}%`;
  messageFontSize: number;
  messageLineHeight: number;
  modalMaxWidth: number;
  drawerWidth: number;
}

export function useSanctuaryLayout(): SanctuaryLayout {
  const { width, height } = useWindowDimensions();
  const safeW = Math.max(width, 320);
  const safeH = Math.max(height, 480);
  const shortestSide = Math.min(safeW, safeH);
  const isLandscape = safeW > safeH;
  const isTablet = shortestSide >= 600;
  const isLargeTablet = shortestSide >= 820;
  const isCompact = safeW < 365 || safeH < 680;
  const isShortHeight = safeH < 680;
  const useTwoColumnStarters = safeW >= 620;

  const wScale = clamp(shortestSide / 390, 0.84, 1.32);
  const hScale = clamp(safeH / 844, 0.78, 1.24);

  const horizontalPadding = isTablet ? 28 : isCompact ? 12 : 15;
  const topBarPaddingH = isTablet ? 24 : isCompact ? 10 : 14;
  const contentMaxWidth = isTablet
    ? Math.min(safeW - horizontalPadding * 2, isLargeTablet ? 860 : 740)
    : safeW;

  const heroBase = isLandscape && !isTablet
    ? clamp(safeH * 0.16, 72, 96)
    : isTablet
      ? clamp(Math.min(shortestSide * 0.165, safeH * 0.145), 110, 144)
      : clamp(safeH * 0.128, 78, 114);
  const heroSize = Math.round(heroBase);

  const splashHeroSize = Math.round(
    isTablet ? clamp(shortestSide * 0.18, 120, 152) : clamp(shortestSide * 0.27, 90, 118),
  );
  const onboardingHeroSize = Math.round(
    isTablet ? clamp(shortestSide * 0.18, 120, 152) : clamp(safeH * 0.135, 86, 122),
  );
  const loginHeroSize = Math.round(
    isTablet ? clamp(shortestSide * 0.14, 100, 128) : clamp(safeH * 0.105, 76, 98),
  );

  const welcomeTitleSize = Math.round(clamp(26 * wScale, 21, 34));
  const welcomeSubtitleSize = Number(clamp(12.5 * wScale, 11.5, 16).toFixed(1));
  const welcomeSubtitleMaxWidth = isTablet ? 520 : isCompact ? 290 : 335;

  const starterTitleSize = Number(clamp(14.8 * wScale, 13.5, 18.5).toFixed(1));
  const starterPromptSize = Number(clamp(11.4 * wScale, 10.8, 14.2).toFixed(1));
  const starterPromptLineHeight = Math.round(starterPromptSize * 1.38);
  const starterCardMinHeight = Math.round(
    isTablet ? 92 : isShortHeight ? 66 : clamp(76 * hScale, 68, 84),
  );
  const starterCardPadV = isTablet ? 15 : isCompact ? 10 : 12;
  const starterCardPadH = isTablet ? 16 : isCompact ? 11 : 13;
  const starterGap = isTablet ? 14 : isShortHeight ? 8 : 10;

  const starterLeftIconSize = Math.round(
    isTablet ? 54 : isCompact ? 40 : clamp(46 * wScale, 42, 50),
  );
  const starterWatermarkSize = Math.round(
    isTablet ? 74 : isCompact ? 50 : clamp(60 * wScale, 54, 68),
  );

  const menuIconSize = Math.round(isTablet ? 48 : isCompact ? 40 : 44);
  const plusIconSize = Math.round(isTablet ? 42 : isCompact ? 34 : 38);

  const inputMaxWidth = isTablet
    ? Math.min(safeW - horizontalPadding * 2, isLargeTablet ? 800 : 700)
    : safeW;
  const inputMinHeight = isTablet ? 58 : isCompact ? 48 : 54;
  const inputFontSize = Number(clamp(14.5 * wScale, 13.5, 17).toFixed(1));

  const bubbleMaxWidthPercent: `${number}%` = isTablet ? '74%' : isCompact ? '86%' : '82%';
  const messageFontSize = Number(clamp(14.8 * wScale, 13.8, 17).toFixed(1));
  const messageLineHeight = Math.round(messageFontSize * 1.48);

  const modalMaxWidth = Math.min(safeW - 32, isTablet ? 520 : 420);
  const drawerWidth = Math.round(Math.min(safeW * 0.82, isTablet ? 380 : 340));

  return {
    width: safeW,
    height: safeH,
    shortestSide,
    isCompact,
    isShortHeight,
    isTablet,
    isLargeTablet,
    isLandscape,
    useTwoColumnStarters,
    contentMaxWidth,
    horizontalPadding,
    topBarPaddingH,
    heroSize,
    splashHeroSize,
    onboardingHeroSize,
    loginHeroSize,
    welcomeTitleSize,
    welcomeSubtitleSize,
    welcomeSubtitleMaxWidth,
    starterTitleSize,
    starterPromptSize,
    starterPromptLineHeight,
    starterCardMinHeight,
    starterCardPadV,
    starterCardPadH,
    starterGap,
    starterLeftIconSize,
    starterWatermarkSize,
    menuIconSize,
    plusIconSize,
    inputMaxWidth,
    inputMinHeight,
    inputFontSize,
    bubbleMaxWidthPercent,
    messageFontSize,
    messageLineHeight,
    modalMaxWidth,
    drawerWidth,
  };
}
