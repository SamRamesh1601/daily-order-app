import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Icon, Surface, Text } from "react-native-paper";
import { colors, spacing } from "../theme";

export function FormSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: string;
  children: ReactNode;
}) {
  return (
    <Surface elevation={0} style={styles.section}>
      <View style={styles.heading}>
        <Icon source={icon} size={24} color={colors.primary} />
        <Text variant="titleMedium">{title}</Text>
      </View>
      {children}
    </Surface>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  section: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.md,
  },
});
