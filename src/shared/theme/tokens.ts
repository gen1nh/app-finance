import type { ViewStyle } from "react-native";

import { useColorScheme } from "react-native";
import { useMemo } from "react";

export type ThemeColors = {
  background: string;
  surface: string;
  card: string;
  cardAlt: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  primarySoft: string;
  primaryMuted: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  white: string;
  info: string;
};

export const lightColors: ThemeColors = {
  background: "#F7F8F5",
  surface: "#F1F5F2",
  card: "#FFFFFF",
  cardAlt: "#EEF4F1",
  border: "#DCE5E0",
  borderStrong: "#B8C7C0",
  text: "#16201C",
  textMuted: "#66736D",
  textSubtle: "#40504A",
  primary: "#0D9488", // Teal 500
  primarySoft: "#CCFBF1", // Teal 100
  primaryMuted: "#0F766E", // Teal 700
  success: "#10B981", // Emerald 500
  successSoft: "#D1FAE5", // Emerald 100
  danger: "#F43F5E", // Rose 500 (Oposto do Teal no círculo cromático)
  dangerSoft: "#FFE4E6", // Rose 100
  warning: "#F59E0B", // Amber 500
  warningSoft: "#FEF3C7", // Amber 100
  white: "#FFFFFF",
  info: "#3B82F6", // Blue 500 (Oposto do Amber no círculo cromático)
};

export const darkColors: ThemeColors = {
  background: "#1E1E1E", // VS Code Dark default
  surface: "#252526",
  card: "#2D2D30",
  cardAlt: "#333333",
  border: "#3E3E42",
  borderStrong: "#555555",
  text: "#D4D4D4",
  textMuted: "#A0A0A0",
  textSubtle: "#808080",
  primary: "#2DD4BF", // Teal 400
  primarySoft: "#115E59", // Teal 800
  primaryMuted: "#0D9488", // Teal 500
  success: "#34D399", // Emerald 400
  successSoft: "#065F46", // Emerald 800
  danger: "#FB7185", // Rose 400 (Oposto perfeito)
  dangerSoft: "#9F1239", // Rose 800
  warning: "#FBBF24", // Amber 400
  warningSoft: "#92400E", // Amber 800
  white: "#FFFFFF",
  info: "#60A5FA", // Blue 400 (Oposto perfeito)
};

export const colors = lightColors; // Fallback for pure backwards compatibility where necessary

export function useAppTheme() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const activeColors = isDark ? darkColors : lightColors;

  return { colors: activeColors, isDark };
}

export function useAppStyles<T>(styleFactory: (colors: ThemeColors) => T): T {
  const { colors: activeColors } = useAppTheme();
  return useMemo(() => styleFactory(activeColors), [activeColors, styleFactory]);
}

export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semiBold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  extraBold: "Inter_800ExtraBold",
  black: "Inter_900Black",
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
} as const;

export const shadows = {
  primary: {
    boxShadow: "0px 8px 20px rgba(15, 118, 110, 0.16)",
  } satisfies ViewStyle,
  button: {
    boxShadow: "0px 8px 16px rgba(15, 118, 110, 0.18)",
  } satisfies ViewStyle,
  none: {
    boxShadow: "none",
  } satisfies ViewStyle,
} as const;
