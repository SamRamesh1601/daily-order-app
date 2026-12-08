import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, DataTable, Snackbar, Surface, Text } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppHeader } from "../components/AppHeader";
import { ReportStatusChip } from "../components/ReportStatusChip";
import { useOrganization } from "../context/OrganizationContext";
import {
  getReport,
  listItems,
  markGenerated,
  Report,
  ReportItem,
} from "../db/reports";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { colors, spacing, theme } from "../theme";
import { formatDate } from "../utils/date";
import { totals } from "../utils/lines";
import { formatMoney } from "../utils/money";

export function ReportSummaryScreen({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, "ReportSummary">) {
  const { reportId, fromEditor } = route.params;
  const db = useSQLiteContext();
  const { organization } = useOrganization();
  const insets = useSafeAreaInsets();
  const [report, setReport] = useState<Report | null>(null);
  const [items, setItems] = useState<ReportItem[]>([]);
  const [message, setMessage] = useState("");

  useFocusEffect(
    useCallback(() => {
      Promise.all([getReport(db, reportId), listItems(db, reportId)]).then(
        ([found, rows]) => {
          setReport(found);
          setItems(rows);
        },
        () => setMessage("Could not load the report"),
      );
    }, [db, reportId]),
  );

  const summary = totals(items);
  const locked = report?.status === "submitted";
  const money = (minor: number) => formatMoney(minor, organization.currency);
  const generate = async () => {
    if (items.length === 0) {
      setMessage("Add at least one product first");
      return;
    }
    try {
      await markGenerated(db, reportId);
      navigation.navigate("PdfPreview", { reportId });
    } catch {
      setMessage("Could not generate the PDF. Please try again.");
    }
  };
  const edit = () =>
    fromEditor
      ? navigation.goBack()
      : navigation.replace("ReportEntry", { reportId });

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Daily Summary"
        icon="clipboard-check"
        onBack={navigation.goBack}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="bodyMedium" style={styles.muted}>
          {locked
            ? "This report is submitted and locked."
            : "Final review: check every line before generating the PDF."}
        </Text>
        {report ? (
          <Surface elevation={0} style={styles.card}>
            <Text variant="titleMedium">{organization.name}</Text>
            <Text variant="bodyMedium">{report.number}</Text>
            <Text variant="bodyMedium">{formatDate(report.date)}</Text>
            <View style={styles.chip}>
              <ReportStatusChip status={report.status} />
            </View>
          </Surface>
        ) : null}
        <Surface elevation={0} style={styles.table}>
          <DataTable>
            <DataTable.Header>
              <DataTable.Title style={styles.name} textStyle={styles.th}>
                Product
              </DataTable.Title>
              <DataTable.Title numeric textStyle={styles.th}>
                Qty
              </DataTable.Title>
              <DataTable.Title
                numeric
                style={styles.amount}
                textStyle={styles.th}
              >
                Total
              </DataTable.Title>
            </DataTable.Header>
            {items.map((item) => (
              <DataTable.Row key={item.id}>
                <View style={[styles.name, styles.nameCell]}>
                  <Text variant="titleSmall">{item.name}</Text>
                  <Text variant="bodySmall" style={styles.muted}>
                    @ {money(item.priceMinor)}
                  </Text>
                </View>
                <DataTable.Cell numeric textStyle={styles.td}>
                  {item.quantity}
                </DataTable.Cell>
                <DataTable.Cell
                  numeric
                  style={styles.amount}
                  textStyle={styles.td}
                >
                  {money(item.priceMinor * item.quantity)}
                </DataTable.Cell>
              </DataTable.Row>
            ))}
          </DataTable>
        </Surface>
        <Surface elevation={0} style={styles.totalCard}>
          <Text variant="bodyMedium">Product types: {summary.types}</Text>
          <Text variant="bodyMedium">Total quantity: {summary.quantity}</Text>
          <Text variant="titleMedium">Grand Total</Text>
          <Text variant="displaySmall" adjustsFontSizeToFit numberOfLines={1}>
            {money(summary.totalMinor)}
          </Text>
        </Surface>
      </ScrollView>
      {report && !locked ? (
        <View
          style={[
            styles.actions,
            { paddingBottom: spacing.md + insets.bottom },
          ]}
        >
          <Button
            mode="outlined"
            icon="pencil"
            contentStyle={styles.big}
            onPress={edit}
          >
            Edit Entries
          </Button>
          <Button
            mode="contained"
            icon="file-pdf-box"
            contentStyle={styles.big}
            onPress={generate}
          >
            Generate PDF
          </Button>
        </View>
      ) : null}
      <Snackbar
        visible={!!message}
        onDismiss={() => setMessage("")}
        duration={2500}
      >
        {message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  chip: { alignItems: "flex-start" },
  table: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  name: { flex: 2 },
  nameCell: { justifyContent: "center", paddingVertical: spacing.sm },
  amount: { flex: 1.6 },
  totalCard: {
    backgroundColor: colors.primaryContainer,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  muted: { color: colors.textSecondary },
  th: {
    ...theme.fonts.labelMedium,
    color: colors.textSecondary,
  },
  td: { ...theme.fonts.bodyMedium },
  big: { minHeight: 52 },
  actions: {
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
});
