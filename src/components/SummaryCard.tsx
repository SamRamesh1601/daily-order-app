import { StyleSheet } from "react-native";
import { Surface, Text } from "react-native-paper";
import { colors, spacing } from "../theme";

export function SummaryCard({
  label,
  value,
  caption,
}: {
  label: string;
  value: number;
  caption: string;
}) {
  return (
    <Surface elevation={0} style={styles.card}>
      <Text variant="labelSmall" style={styles.muted}>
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
