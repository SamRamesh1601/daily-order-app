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
  onDelete?: () => void;
}) {
  return (
    <Surface elevation={0}>
      <TouchableRipple onPress={onPress} borderless style={styles.touch}>
        <View style={styles.row}>
          <View style={styles.left}>
            <Text variant="titleLarge">{formatDate(report.date)}</Text>
            <Text variant="bodySmall" style={styles.muted}>
              {report.productCount}{" "}
              {report.productCount === 1 ? "Product" : "Products"}
            </Text>
            <Text variant="bodySmall" style={styles.muted}>
              {report.number}
            </Text>
          </View>
<View style={styles.right}>


<View style={styles.Pricerow}>
    <Text variant="titleMedium" style={{color: colors.primary}}>
    {formatMoney(report.totalMinor, currency)}
  </Text>

          <Icon source="chevron-right" size={24} color={colors.textSecondary} />
</View>


{onDelete &&  <Button
    icon="delete"
    mode="contained"
    buttonColor={colors.error}
    onPress={onDelete}
    compact
    style={{minHeight: 8, borderRadius: 20, width: 100}}
    labelStyle={{fontSize : 16}}
    accessibilityLabel={`Delete ${report.number}`}
  >
    Delete
  </Button>}

</View>
        </View>
      </TouchableRipple>
    </Surface>
  );
}

const styles = StyleSheet.create({
  touch: { borderRadius: 12 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
  },
  Pricerow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  left: { flex: 1, gap: spacing.xs },
  right: {
  alignItems: "flex-end",
  gap: spacing.md,
  alignSelf: "stretch",
},
  muted: { color: colors.textSecondary },
});
