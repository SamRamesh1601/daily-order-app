import { StyleSheet, View } from "react-native";
import { Button, Divider, IconButton, Surface, Text } from "react-native-paper";
import type { ReportItem } from "../db/reports";
import { colors, spacing } from "../theme";
import type { CurrencyCode } from "../utils/currency";
import { formatMoney } from "../utils/money";

type Props = {
  item: ReportItem;
  currency: CurrencyCode;
  onStep: (delta: number) => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function ProductCard({
  item,
  currency,
  onStep,
  onEdit,
  onDelete,
}: Props) {
  return (
    <Surface elevation={0} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text variant="titleMedium">{item.name}</Text>
          <Text variant="bodyMedium" style={styles.muted}>
            {formatMoney(item.priceMinor, currency)} × {item.quantity}
          </Text>
        </View>
        <Text variant="titleMedium" style={styles.total}>
          {formatMoney(item.priceMinor * item.quantity, currency)}
        </Text>
      </View>
      <Divider />
      <View style={styles.row}>
        <IconButton
          mode="outlined"
          size={24}
          icon="minus"
          disabled={item.quantity <= 1}
          onPress={() => onStep(-1)}
          accessibilityLabel="Decrease quantity"
        />
        <Text variant="titleLarge">{item.quantity}</Text>
        <IconButton
          mode="outlined"
          size={24}
          icon="plus"
          onPress={() => onStep(1)}
          accessibilityLabel="Increase quantity"
        />
      </View>
      <View style={styles.actions}>
        <Button
          icon="pencil"
          onPress={onEdit}
          accessibilityLabel={`Edit ${item.name}`}
        >
          Edit
        </Button>
        <Button
          icon="delete"
          textColor={colors.error}
          onPress={onDelete}
          accessibilityLabel={`Delete ${item.name}`}
        >
          Delete
        </Button>
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.sm,
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  flex: { flex: 1 },
  actions: { flexDirection: "row", justifyContent: "flex-end" },
  muted: { color: colors.textSecondary },
  total: { color: colors.primary },
});
