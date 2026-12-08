import { MD3LightTheme } from "react-native-paper";
import type { MD3Theme } from "react-native-paper";

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const colors = {
  primary: "#16864A",
  primaryContainer: "#D8F3DF",
  onPrimaryContainer: "#00210D",
  secondary: "#64748B",
  background: "#F3F4F6",
  surface: "#FFFFFF",
  text: "#171717",
  textSecondary: "#737373",
  border: "#E5E7EB",
  warning: "#D97706",
  warningContainer: "#FFEDE3",
  error: "#DC2626",
} as const;

const regular = { fontFamily: "Inter_400Regular", fontWeight: "400" as const };
const medium = { fontFamily: "Inter_500Medium", fontWeight: "500" as const };
const semibold = {
  fontFamily: "Inter_600SemiBold",
  fontWeight: "600" as const,
};
const bold = { fontFamily: "Inter_700Bold", fontWeight: "700" as const };

const base = MD3LightTheme.fonts;

const fonts: MD3Theme["fonts"] = {
  ...base,
  displayLarge: { ...base.displayLarge, ...bold },
  displayMedium: { ...base.displayMedium, ...bold },
  displaySmall: { ...base.displaySmall, ...bold },
  headlineLarge: { ...base.headlineLarge, ...semibold },
  headlineMedium: { ...base.headlineMedium, ...semibold },
  headlineSmall: { ...base.headlineSmall, ...semibold },
  titleLarge: { ...base.titleLarge, ...semibold },
  titleMedium: { ...base.titleMedium, ...semibold },
  titleSmall: { ...base.titleSmall, ...semibold },
  labelLarge: { ...base.labelLarge, ...semibold },
  labelMedium: { ...base.labelMedium, ...medium },
  labelSmall: { ...base.labelSmall, ...medium },
  bodyLarge: { ...base.bodyLarge, ...regular },
  bodyMedium: { ...base.bodyMedium, ...regular },
  bodySmall: { ...base.bodySmall, ...regular },
  default: { ...base.default, ...regular },
};

export const theme: MD3Theme = {
  ...MD3LightTheme,
  roundness: 3,
  fonts,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    onPrimary: "#FFFFFF",
    primaryContainer: colors.primaryContainer,
    onPrimaryContainer: colors.onPrimaryContainer,
    secondary: colors.secondary,
    secondaryContainer: colors.primaryContainer,
    onSecondaryContainer: colors.onPrimaryContainer,
    background: colors.background,
    onBackground: colors.text,
    surface: colors.surface,
    onSurface: colors.text,
    surfaceVariant: "#F9FAFB",
    onSurfaceVariant: "#525252",
    outline: "#D1D5DB",
    outlineVariant: colors.border,
    error: colors.error,
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level1: colors.surface,
      level2: colors.surface,
      level3: colors.surface,
    },
  },
};
