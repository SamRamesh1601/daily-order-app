import { StyleSheet, View } from 'react-native';
import { Surface, Text } from 'react-native-paper';
import type { ReportSummary } from '../db/reports';
import { colors, spacing } from '../theme';
import type { CurrencyCode } from '../utils/currency';
import { formatDate } from '../utils/date';
import { formatMoney } from '../utils/money';
import { ReportStatusChip } from './ReportStatusChip';

export function ReportListItem({ report, currency }: { report: ReportSummary; currency: CurrencyCode }) {
  return (
    <Surface elevation={0} style={styles.row}>
      <View style={styles.left}>
        <Text variant="titleSmall">{report.number}</Text>
        <Text variant="bodySmall" style={styles.muted}>
          {formatDate(report.date)} • {report.productCount} {report.productCount === 1 ? 'product' : 'products'}
        </Text>
      </View>
      <View style={styles.right}>
        <Text variant="titleSmall">{formatMoney(report.totalMinor, currency)}</Text>
        <ReportStatusChip status={report.status} />
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: spacing.md },
  left: { flex: 1, gap: spacing.xs },
  right: { alignItems: 'flex-end', gap: spacing.xs },
  muted: { color: colors.textSecondary },
});
