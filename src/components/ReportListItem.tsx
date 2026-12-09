import { StyleSheet, View } from "react-native";
import { Button, Icon, Surface, Text, TouchableRipple } from "react-native-paper";
import type { ReportSummary } from "../db/reports";
import { colors, spacing } from "../theme";
import type { CurrencyCode } from "../utils/currency";
import { formatDate } from "../utils/date";
import { formatMoney } from "../utils/money";
import { ReportStatusChip } from "./ReportStatusChip";

export function ReportListItem({
  report,
  currency,
  onPress,
  onDelete
}: {
  report: ReportSummary;
  currency: CurrencyCode;
  onPress: () => void;
  onDelete: () => void;
}) {
  return (
    <Surface elevation={0}>
      <TouchableRipple onPress={onPress} borderless style={styles.touch}>
        <View style={styles.row}>
          <View style={styles.left}>
            <Text variant="titleSmall">{formatDate(report.date)}</Text>
            <Text variant="bodySmall" style={styles.muted}>
              {report.productCount}{" "}
              {report.productCount === 1 ? "product" : "products"}
            </Text>
            <Text variant="bodySmall" style={styles.muted}>
              {report.number}
            </Text>
          </View>
<View style={styles.right}>
  <Text variant="titleSmall">
    {formatMoney(report.totalMinor, currency)}
  </Text>

  <Button
    icon="delete"
    mode="contained"
    buttonColor={colors.error}
    onPress={onDelete}
    accessibilityLabel={`Delete ${report.number}`}
  >
    Delete
  </Button>
</View>
          <Icon source="chevron-right" size={24} color={colors.textSecondary} />
        </View>
      </TouchableRipple>
    </Surface>
  );
}

const styles = StyleSheet.create({
  touch: { borderRadius: 12 },
  row: {
    flexDirection: "row",
      alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
  },
  left: { flex: 1, gap: spacing.xs },
  right: {
  alignItems: "flex-end",
  justifyContent: "flex-end",
  gap: spacing.xs,
  alignSelf: "stretch",
},
  muted: { color: colors.textSecondary },
});
