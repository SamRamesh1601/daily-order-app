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
  textSecondary: "#525252",
  border: "#E5E7EB",
  warning: "#D97706",
  warningContainer: "#FFEDE3",
  error: "#DC2626",
} as const;

// Larger than the Material 3 defaults, for comfortable reading at 40-45+.
export const fontSizes = {
  input: 18,
  listTitle: 18,
  listDescription: 16,
  tab: 14,
} as const;

// Each weight is its own Inter file, so fontWeight stays "normal". A numeric
// weight on a custom font can make some Android phones use the device font.
const face = (fontFamily: string) => ({
  fontFamily,
  fontWeight: "normal" as const,
});
const regular = face("Inter_400Regular");
const medium = face("Inter_500Medium");
const semibold = face("Inter_600SemiBold");
const bold = face("Inter_700Bold");

const base = MD3LightTheme.fonts;

const type = (
  variant: (typeof base)["bodyLarge"],
  weight: typeof regular,
  fontSize: number,
  lineHeight: number,
) => ({ ...variant, ...weight, fontSize, lineHeight });

const fonts: MD3Theme["fonts"] = {
  displayLarge: type(base.displayLarge, bold, 57, 68),
  displayMedium: type(base.displayMedium, bold, 45, 54),
  displaySmall: type(base.displaySmall, bold, 38, 46),
  headlineLarge: type(base.headlineLarge, semibold, 34, 42),
  headlineMedium: type(base.headlineMedium, semibold, 32, 40),
  headlineSmall: type(base.headlineSmall, semibold, 26, 34),
  titleLarge: type(base.titleLarge, semibold, 23, 30),
  titleMedium: type(base.titleMedium, semibold, 19, 26),
  titleSmall: type(base.titleSmall, semibold, 17, 24),
  labelLarge: type(base.labelLarge, semibold, 17, 24),
  labelMedium: type(base.labelMedium, medium, 15, 20),
  labelSmall: type(base.labelSmall, medium, 14, 20),
  bodyLarge: type(base.bodyLarge, regular, 18, 26),
  bodyMedium: type(base.bodyMedium, regular, 17, 24),
  bodySmall: type(base.bodySmall, regular, 15, 22),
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
