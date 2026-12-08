import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { Surface, Text } from "react-native-paper";
import { colors, spacing } from "../theme";

export function FormSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Surface elevation={0} style={styles.section}>
      <Text variant="titleSmall">{title}</Text>
      {children}
    </Surface>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.md,
  },
});
