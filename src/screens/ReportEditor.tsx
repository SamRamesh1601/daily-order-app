import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { Button, Divider, Icon, Snackbar, Text } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppHeader } from "../components/AppHeader";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ErrorText } from "../components/ErrorText";
import { ReportStatusChip } from "../components/ReportStatusChip";
import { useOrganization } from "../context/OrganizationContext";
import {
  getReport,
  getReportByDate,
  LineInput,
  listItems,
  markGenerated,
  markSubmitted,
  ReportStatus,
  saveLines,
} from "../db/reports";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { printPdf, sharePdf } from "../services/pdf";
import { colors, spacing, theme } from "../theme";
import { CURRENCIES } from "../utils/currency";
import { todayKey } from "../utils/date";
import { parsePrice, parseQuantity } from "../utils/lines";
import { formatMoney } from "../utils/money";

type EditorProps = {
  /** Open one specific report. Without it, the report for `date` is used. */
  reportId?: number;
  /** The report date to work on (defaults to today). */
  date?: string;
  /** Makes the date field tappable so another date can be chosen. */
  onPickDate?: () => void;
  onBack?: () => void;
};

type Row = { key: string; name: string; price: string; qty: string };
type Busy = "submit" | "share" | null;
type Field = "name" | "price" | "qty";

const SAVE_DELAY = 600;

function check(row: Row) {
  const priceMinor = parsePrice(row.price);
  const quantity = parseQuantity(row.qty);
  const name = row.name.trim();
  return {
    empty: !name && !row.price.trim() && !row.qty.trim(),
    ok: {
      name: name !== "",
      price: priceMinor !== null,
      qty: quantity !== null,
    },
    line:
      name && priceMinor !== null && quantity !== null
        ? ({ name, priceMinor, quantity } satisfies LineInput)
        : null,
  };
}

const validLines = (rows: Row[]) =>
  rows.flatMap((row) => check(row).line ?? []);

/** "2026-12-08" -> "08/12/2026" */
const slashDate = (key: string) => key.split("-").reverse().join("/");

export function ReportEditor({
  reportId,
  date: chosenDate,
  onPickDate,
  onBack,
}: EditorProps) {
  const db = useSQLiteContext();
  const { organization } = useOrganization();
  const insets = useSafeAreaInsets();
  const date = chosenDate ?? todayKey();
  const loadKey = `${reportId ?? "date"}|${date}`;

  const counter = useRef(0);
  const blank = useCallback(
    (): Row => ({
      key: `row${counter.current++}`,
      name: "",
      price: "",
      qty: "",
    }),
    [],
  );
  const [rows, setRows] = useState<Row[]>(() => [blank()]);
  const [loaded, setLoaded] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [removing, setRemoving] = useState<Row | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [message, setMessage] = useState("");

  // Latest values for the save code, which can run after a render.
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const idRef = useRef<number | null>(null);
  const keyRef = useRef(loadKey);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Writes the valid rows to the database if anything changed. */
  const save = useCallback(
    async (forDate: string, key: string, force = false) => {
      clearTimeout(timer.current);
      if (!dirty.current && !force) return idRef.current;
      dirty.current = false;
      const lines = validLines(rowsRef.current);
      const id = await saveLines(db, idRef.current, forDate, lines);
      if (keyRef.current === key) {
        idRef.current = id;
      }
      return id;
    },
    [db],
  );

  // Load the report when the screen opens or the date changes. Unsaved edits to
  // the previous report are written first.
  useEffect(() => {
    let cancelled = false;
    keyRef.current = loadKey;
    idRef.current = null;
    dirty.current = false;
    setLoaded(false);
    (async () => {
      try {
        const found =
          reportId === undefined
            ? await getReportByDate(db, date)
            : await getReport(db, reportId);
        const items = found ? await listItems(db, found.id) : [];
        if (cancelled) return;
        idRef.current = found?.id ?? null;
        setRows(
          items.length > 0
            ? items.map((item) => ({
                key: `row${counter.current++}`,
                name: item.name,
                price: String(item.priceMinor / 100),
                qty: String(item.quantity),
              }))
            : [blank()],
        );
        setShowErrors(false);
        setLoaded(true);
      } catch {
        if (!cancelled) setMessage("Could not load the bill");
      }
    })();
    const forDate = date;
    const key = loadKey;
    return () => {
      cancelled = true;
      save(forDate, key).catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, loadKey]);

  // Save a moment after the last change, and when the app goes to the background.
  useEffect(() => {
    if (!dirty.current) return;
    timer.current = setTimeout(() => {
      save(date, loadKey).catch(() => setMessage("Could not save the bill"));
    }, SAVE_DELAY);
    return () => clearTimeout(timer.current);
  }, [rows, save, date, loadKey]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") save(date, loadKey).catch(() => {});
    });
    return () => subscription.remove();
  }, [save, date, loadKey]);

  const change = (key: string, field: Field, value: string) => {
    dirty.current = true;
    setRows((current) =>
      current.map((row) =>
        row.key === key ? { ...row, [field]: value } : row,
      ),
    );
  };

  const addRow = () => {
    setRows((current) => [...current, blank()]);
  };

  const removeRow = (key: string) => {
    dirty.current = true;
    setRows((current) => {
      const next = current.filter((row) => row.key !== key);
      return next.length > 0 ? next : [blank()];
    });
  };

  // A row without a name blocks adding another one.
  const canAdd = rows.every((row) => row.name.trim() !== "");

  const total = validLines(rows).reduce(
    (sum, line) => sum + line.priceMinor * line.quantity,
    0,
  );
  const symbol = CURRENCIES.find(
    (c) => c.value === organization.currency,
  )!.label.split(" ")[0];

  /** Saves, makes a fresh PDF from the saved lines, then shares or prints it. */
  const finish = async (kind: Exclude<Busy, null>) => {
    const filled = rows.filter((row) => !check(row).empty);
    if (filled.some((row) => !check(row).line)) {
      setShowErrors(true);
      setMessage("Fill the name, price and quantity in every row");
      return;
    }
    if (filled.length === 0) {
      setShowErrors(true);
      setMessage("Add at least one product first");
      return;
    }
    setBusy(kind);
    try {
      const id = await save(date, loadKey, true);
      const report = id === null ? null : await getReport(db, id);
      if (!report) throw new Error("Report was not saved");
      const items = await listItems(db, report.id);
      if (kind === "share") {
        await sharePdf(organization, report, items);
        await markGenerated(db, report.id);
      } else {
        await printPdf(organization, report, items);
        await markSubmitted(db, report.id);
      }
      if (kind === "submit") setMessage("Bill submitted");
    } catch {
      setMessage(
        kind === "share"
          ? "Could not share the bill. Please try again."
          : "Could not create the bill. Please try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const deleteRow = (row: Row) =>
    check(row).empty ? removeRow(row.key) : setRemoving(row);

  const onReset = () => {
  setRows((prev) => [blank()]);
  setShowErrors(false);
  setMessage("");
  }

  const inputFont = {
    ...theme.fonts.bodyLarge,
    fontSize: 16,
    lineHeight: 22,
  };

  return (
    <View style={styles.screen}>
      <AppHeader title={"Manage Bill"} icon="file-document" onBack={onBack} onReset={reportId ? undefined : onReset}  />
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >

          <View style={styles.dateRow}>
            <Text variant="titleLarge">Date:</Text>
            <Pressable
              onPress={onPickDate}
              disabled={!onPickDate}
              accessibilityRole="button"
              accessibilityLabel={`Date ${slashDate(date)}. Tap to change`}
              style={styles.dateBox}
            >
              <Icon source="calendar-month" size={26} color={colors.text} />
              <Text variant="bodyLarge">{slashDate(date)}</Text>
              {onPickDate ? (
                <Icon
                  source="chevron-down"
                  size={22}
                  color={colors.textSecondary}
                />
              ) : null}
            </Pressable>
          </View>

          <View style={styles.table}>
            <View style={[styles.tr, styles.head]}>
              <Text style={[styles.th, styles.cName]}>Product Name</Text>
              <Text style={[styles.th, styles.cPrice]}>Price ({symbol})</Text>
              <Text style={[styles.th, styles.cQty]}>Qty</Text>
              <Text style={[styles.th, styles.cTotal]}>Total</Text>
              <View style={styles.cAction}>
                <Icon
                  source="delete-outline"
                  size={22}
                  color={colors.textSecondary}
                />
              </View>
            </View>

            {rows.map((row) => {
              const state = check(row);
              const bad = (field: Field) =>
                showErrors && !state.empty && !state.ok[field];
              const lineTotal = state.line
                ? state.line.priceMinor * state.line.quantity
                : 0;
              return (
                <View key={row.key} style={[styles.tr, styles.body]}>
                  <View style={styles.cName}>
                    <TextInput
                      value={row.name}
                      onChangeText={(text) => change(row.key, "name", text)}
                      placeholder="Product"
                      placeholderTextColor={colors.textSecondary}
                      multiline
                      maxFontSizeMultiplier={1.2}
                      accessibilityLabel="Product name"
                      style={[
                        styles.input,
                        inputFont,
                        bad("name") && styles.bad,
                      ]}
                    />
                  </View>
                  <View style={styles.cPrice}>
                    <TextInput
                      value={row.price}
                      onChangeText={(text) => change(row.key, "price", text)}
                      placeholder="0"
                      placeholderTextColor={colors.textSecondary}
                      keyboardType="decimal-pad"
                      maxFontSizeMultiplier={1.2}
                      accessibilityLabel="Price"
                      style={[
                        styles.input,
                        inputFont,
                        bad("price") && styles.bad,
                      ]}
                    />
                  </View>
                  <View style={styles.cQty}>
                    <TextInput
                      value={row.qty}
                      onChangeText={(text) => change(row.key, "qty", text)}
                      placeholder="0"
                      placeholderTextColor={colors.textSecondary}
                      keyboardType="number-pad"
                      maxFontSizeMultiplier={1.2}
                      accessibilityLabel="Quantity"
                      style={[
                        styles.input,
                        inputFont,
                        bad("qty") && styles.bad,
                      ]}
                    />
                  </View>
                  <View style={[styles.cTotal, styles.totalCell]}>
                    <Text
                      variant="titleSmall"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      maxFontSizeMultiplier={1.2}
                      style={styles.lineTotal}
                    >
                      {formatMoney(lineTotal, organization.currency)}
                    </Text>
                  </View>
                  <View style={styles.cAction}>
                    <Pressable
                      onPress={() => deleteRow(row)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel="Delete row"
                      style={styles.trash}
                    >
                      <Icon source="delete" size={26} color={colors.error} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>

          <Button
            mode="outlined"
            icon="plus-circle"
            disabled={!canAdd}
            onPress={addRow}
            contentStyle={styles.big}
          >
            Add Product
          </Button>
          {!canAdd ? (
            <Text variant="bodyMedium" style={styles.hint}>
              Type a product name in every row to add another.
            </Text>
          ) : null}
          {showErrors ? (
            <ErrorText>
              Every row needs a name, a price above 0 and a whole quantity.
            </ErrorText>
          ) : null}
        </ScrollView>
        <Divider style={{height: spacing.xs * 0.5}} />
        <View
          style={[
            styles.footer,
            { paddingBottom: spacing.md + (onBack ? insets.bottom : 0) },
          ]}
        >
          <View style={styles.totalRow}>
            <Text variant="titleLarge">Final Total:</Text>
            <View style={styles.totalBox}>
              <Text
                variant="headlineSmall"
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.2}
              >
                {formatMoney(total, organization.currency)}
              </Text>
            </View>
          </View>
          <View style={styles.buttons}>
            <Button
              icon="download"
              textColor={colors.surface}
              style={[styles.share, styles.shareButton]}
              contentStyle={styles.big}
              labelStyle={styles.label}
              disabled={!loaded || busy !== null}
              loading={busy === "share"}
              onPress={() => finish("share")}
            >
              Share Bill
            </Button>
          </View>
        </View>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={removing !== null}
        title="Remove this row?"
        message={`Remove "${removing?.name.trim() || "this product"}" from the bill?`}
        confirmLabel="Remove"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          const row = removing!;
          setRemoving(null);
          removeRow(row.key);
        }}
      />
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

const WHATSAPP = "#128C3E";
const GRID = "#D1D5DB";

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.md, gap: spacing.md },
  title: { textAlign: "center", color: colors.text },
  rule: { height: 1, backgroundColor: colors.text },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  dateBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: GRID,
    borderRadius: 12,
  },
  table: { borderWidth: 1, borderColor: GRID, borderRadius: 4 },
  tr: { flexDirection: "row", alignItems: "center" },
  head: { backgroundColor: "#F3F4F6" },
  body: { borderTopWidth: 1, borderTopColor: GRID, alignItems: "stretch" },
  th: {
    fontFamily: theme.fonts.titleSmall.fontFamily,
    fontSize: 14,
    lineHeight: 18,
    color: colors.text,
    textAlign: "center",
    paddingVertical: spacing.md,
  },
  cName: { flex: 2.4, paddingHorizontal: 4 },
  cPrice: { flex: 1.5, paddingHorizontal: 4 },
  cQty: { flex: 1, paddingHorizontal: 4 },
  cTotal: { flex: 1.9, paddingHorizontal: 4 },
  cAction: { width: 44, alignItems: "center", justifyContent: "center" },
  input: {
    minHeight: 48,
    marginVertical: 6,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: GRID,
    borderRadius: 8,
    color: colors.text,
    textAlignVertical: "center",
  },
  hint: { color: colors.textSecondary },
  bad: { borderColor: colors.error, borderWidth: 2 },
  totalCell: { justifyContent: "center", alignItems: "flex-end" },
  lineTotal: { color: colors.text, textAlign: "right" },
  trash: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  big: { minHeight: 56 },
  footer: {
    gap: spacing.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: spacing.md,
  },
  totalBox: {
    flexShrink: 1,
    backgroundColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  buttons: { flexDirection: "row", gap: spacing.md },
  submit: { flex: 0.85, borderColor: colors.text, borderWidth: 2 },
  share: { flex: 1.15, backgroundColor: colors.primary, borderWidth: 2 },
  submitButton: { borderRadius: 12 },
  shareButton: { borderRadius: 12 },
  label: { fontSize: 18, lineHeight: 20 },
});