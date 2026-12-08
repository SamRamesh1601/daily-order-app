import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";
import { colors, spacing } from "../theme";

type Props = { icon: string; title: string; message: string };

export function EmptyState({ icon, title, message }: Props) {
  return (
    <View style={styles.container}>
      <Icon source={icon} size={48} color={colors.textSecondary} />
      <Text variant="titleMedium">{title}</Text>
      <Text variant="bodyMedium" style={styles.message}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm,
  },
  message: { color: colors.textSecondary, textAlign: "center" },
});
