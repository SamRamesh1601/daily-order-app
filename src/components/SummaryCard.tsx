import { StyleSheet } from "react-native";
import { Icon, Surface, Text } from "react-native-paper";
import { colors, spacing } from "../theme";

export function SummaryCard({
  icon,
  label,
  value,
  caption,
}: {
  icon: string;
  label: string;
  value: number;
  caption: string;
}) {
  return (
    <Surface elevation={0} style={styles.card}>
      <Icon source={icon} size={28} color={colors.primary} />
      <Text variant="labelMedium" style={styles.muted}>
        {label}
      </Text>
      <Text variant="headlineSmall">{value}</Text>
      <Text variant="bodySmall" style={styles.muted}>
        {caption}
      </Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  muted: { color: colors.textSecondary },
});
