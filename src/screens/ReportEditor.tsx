import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  AppState,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, Snackbar, Text } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AddProductForm } from "../components/AddProductForm";
import { AppHeader } from "../components/AppHeader";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EditLineDialog } from "../components/EditLineDialog";
import { EmptyState } from "../components/EmptyState";
import { ProductCard } from "../components/ProductCard";
import { useOrganization } from "../context/OrganizationContext";
import { listActiveProducts, Product, saveProductIfNew } from "../db/products";
import {
  addItem,
  changeQuantity,
  deleteItem,
  getReport,
  getReportByDate,
  LineInput,
  listItems,
  Report,
  ReportItem,
  updateItem,
} from "../db/reports";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { colors, spacing } from "../theme";
import { formatDate, reportNumber, todayKey } from "../utils/date";
import { totals } from "../utils/lines";
import { formatMoney } from "../utils/money";

type EditorProps = {
  /** Open one specific report. Without it, the report for `date` is used. */
  reportId?: number;
  /** The report date to work on (defaults to today). */
  date?: string;
  /** Shows a "Change date" button next to the date. */
  onPickDate?: () => void;
  onBack?: () => void;
};

export function ReportEditor({
  reportId,
  date: chosenDate,
  onPickDate,
  onBack,
}: EditorProps) {
  const db = useSQLiteContext();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { organization } = useOrganization();
  const insets = useSafeAreaInsets();
  const [report, setReport] = useState<Report | null>(null);
  const [items, setItems] = useState<ReportItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<ReportItem | null>(null);
  const [removing, setRemoving] = useState<ReportItem | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(
    async (id = reportId) => {
      try {
        const found =
          id === undefined
            ? await getReportByDate(db, chosenDate ?? todayKey())
            : await getReport(db, id);
        setItems(found ? await listItems(db, found.id) : []);
        setReport(found);
        setProducts(await listActiveProducts(db));
      } catch {
        setMessage("Could not load the report");
      }
    },
    [db, reportId, chosenDate],
  );

  useFocusEffect(
    useCallback(() => {
      load();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") load();
      });
      return () => subscription.remove();
    }, [load]),
  );

  const run = async (
    change: () => Promise<number | void>,
    success?: string,
  ) => {
    try {
      const id = await change();
      await load(typeof id === "number" ? id : report?.id);
      if (success) setMessage(success);
      return true;
    } catch {
      setMessage("Could not save the change");
      return false;
    }
  };

  const add = (line: LineInput, saveToProducts: boolean) =>
    run(async () => {
      const id = await addItem(db, report?.id ?? null, line, chosenDate);
      if (saveToProducts)
        await saveProductIfNew(db, line.name, line.priceMinor);
      return id;
    }, `${line.name} added`);

  const date = report?.date ?? chosenDate ?? todayKey();
  const number = report?.number ?? reportNumber(date);
  const summary = totals(items);
  const openSummary = () =>
    report &&
    navigation.navigate("ReportSummary", {
      reportId: report.id,
      fromEditor: true,
    });

  const onReset = () => {
    setItems([]);
    setReport(null);
    setMessage("")
  }

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Order Report"
        icon="file-document"
        onBack={onBack}
        onRefresh={reportId ? undefined : onReset}
      />
      <View style={styles.meta}>
        <View style={styles.flex}>
          <Text variant="labelLarge">
            {formatDate(date)}
          </Text>
          <Text variant="labelSmall" style={styles.muted}>
            {number}
          </Text>
        </View>
        {onPickDate ? (
          <Button
            compact
            icon="calendar-edit"
            mode="outlined"
            onPress={onPickDate}
          >
            Change date
          </Button>
        ) : null}
      </View>

      {report?.status === "submitted" ? (
        <>
          <EmptyState
            icon="lock"
            title="Report submitted"
            message="The report for this date is locked and cannot be edited."
          />
          <Button
            mode="contained"
            icon="eye"
            style={styles.viewLocked}
            onPress={() =>
              navigation.navigate("PdfPreview", { reportId: report.id })
            }
          >
            View Report
          </Button>
          {onPickDate ? (
            <Button
              icon="calendar"
              style={styles.chooseDate}
              onPress={onPickDate}
            >
              Choose another date
            </Button>
          ) : null}
        </>
      ) : (
        <KeyboardAvoidingView behavior="padding" style={styles.screen}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <AddProductForm
              products={products}
              currency={organization.currency}
              onAdd={add}
            />
            <Text variant="titleMedium">Added Products</Text>
            {items.length === 0 ? (
              <Text style={styles.muted}>No products added yet.</Text>
            ) : null}
            {items.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                currency={organization.currency}
                onStep={(delta) =>
                  run(() => changeQuantity(db, report!.id, item.id, delta))
                }
                onEdit={() => setEditing(item)}
                onDelete={() => setRemoving(item)}
              />
            ))}
          </ScrollView>
          <View
            style={[
              styles.footer,
              { paddingBottom: spacing.md + (onBack ? insets.bottom : 0) },
            ]}
          >
            <View>
              <Text variant="labelMedium" style={styles.muted}>
                {summary.types} types • {summary.quantity} units
              </Text>
              <Text variant="headlineSmall">
                {formatMoney(summary.totalMinor, organization.currency)}
              </Text>
            </View>
            <Button
              mode="contained"
              icon="clipboard-check"
              contentStyle={styles.big}
              disabled={items.length === 0}
              onPress={openSummary}
            >
              Create Bill
            </Button>
          </View>
        </KeyboardAvoidingView>
      )}

      {editing ? (
        <EditLineDialog
          item={editing}
          onCancel={() => setEditing(null)}
          onSave={(line) => {
            setEditing(null);
            run(
              () => updateItem(db, report!.id, editing.id, line),
              "Line updated",
            );
          }}
        />
      ) : null}
      <ConfirmDialog
        visible={removing !== null}
        title="Remove product?"
        message={`Remove "${removing?.name ?? ""}" from this report?`}
        confirmLabel="Remove"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          const item = removing!;
          setRemoving(null);
          run(() => deleteItem(db, report!.id, item.id), "Product removed");
        }}
      />
      <Snackbar
        visible={!!message}
        onDismiss={() => setMessage("")}
        duration={2000}
      >
        {message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  content: { padding: spacing.lg, gap: spacing.md },
  big: { minHeight: 56 },
  footer: {
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  flex: { flex: 1 },
  muted: { color: colors.textSecondary },
  viewLocked: { marginHorizontal: spacing.lg },
  chooseDate: { margin: spacing.lg },
});
