import { StyleSheet, View } from "react-native";
import { Button, Card, Icon, IconButton, Text, useTheme } from "react-native-paper";
import type { ReportSummary } from "../db/reports";
import { spacing, theme } from "../theme";
import type { CurrencyCode } from "../utils/currency";
import { formatDate } from "../utils/date";
import { formatMoney } from "../utils/money";

type Props = {
  report: ReportSummary;
  currency: CurrencyCode;
  onPress: () => void;
  /** When given, a delete button is shown. */
  onDelete?: () => void;
};

export function ReportListItem({ report, currency, onPress, onDelete }: Props) {
  const { colors } = useTheme();
  const count = `${report.productCount} ${report.productCount === 1 ? "Product" : "Products"}`;

  return (
    <Card
      mode="outlined"
      onPress={onPress}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
      accessibilityLabel={`${formatDate(report.date)}, ${report.number}, ${formatMoney(report.totalMinor, currency)}`}
    >
      <Card.Content style={styles.content}>
        <View style={styles.left}>
          <Text variant="titleMedium">{formatDate(report.date)}</Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {report.number}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {count}
          </Text>
        </View>
        <View style={styles.right}>
          <View style={{flexDirection: "row"}}>
          <Text variant="titleMedium" style={{ color: colors.primary }}>
            {formatMoney(report.totalMinor, currency)}
          </Text>
                  <Icon source="chevron-right" size={24} color={colors.onPrimaryContainer} />
</View>
          {onDelete ? (
            <Button
              icon="delete-outline"
              mode="contained-tonal"
              onPress={onDelete}
              buttonColor={colors.errorContainer}
              labelStyle={theme.fonts.labelMedium}
              style={[styles.delete]}
              accessibilityLabel={`Delete ${report.number}`} children={"Delete"}  
                        />
          ) : null}
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12 },
  content: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  left: { flex: 1, gap: spacing.xs },
  right: { alignItems: "flex-end", justifyContent: "space-between" },
  delete: { margin: 0, },
});