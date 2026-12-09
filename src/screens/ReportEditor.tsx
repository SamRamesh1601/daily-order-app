import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  Keyboard,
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
import {
  getReport,
  LineInput,
  listItems,
  markGenerated,
  markSubmitted,
  saveLines,
} from "../db/reports";
import { printPdf, sharePdf } from "../services/pdf";
import { colors, spacing, theme } from "../theme";
import { CURRENCIES } from "../utils/currency";
import { todayKey } from "../utils/date";
import { parsePrice, parseQuantity } from "../utils/lines";
import { formatMoney } from "../utils/money";
import { ORGANIZATION } from "../config";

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
type Busy = "print" | "share" | null;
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
  const insets = useSafeAreaInsets();
  const date = chosenDate ?? todayKey();
  // A new bill is never looked up by date: several bills can share one date.
  const loadKey = reportId === undefined ? "new" : `id${reportId}`;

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

  /**
   * When every row is completely filled, adds one empty row at the end.
   * It never removes rows, so clearing values in an earlier row leaves the
   * empty row where it is (and never creates a second one).
   */
  const withNextRow = useCallback(
    (list: Row[]): Row[] =>
      list.length > 0 && list.every((row) => check(row).line !== null)
        ? [...list, blank()]
        : list,
    [blank],
  );

  const [rows, setRows] = useState<Row[]>(() => [blank()]);
  const [loaded, setLoaded] = useState(false);
  const [removing, setRemoving] = useState<Row | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [message, setMessage] = useState("");
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const prevCount = useRef(1);

  // Keep the Share Bill footer out of the way while the keyboard is open.
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardOpen(true),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardOpen(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Latest values for the save code, which can run after a render.
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const idRef = useRef<number | null>(null);
  const keyRef = useRef(loadKey);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Bumped by Reset so a save still in flight cannot attach the old bill's id
  // to the new one. Saves also run one after another, so two quick saves
  // cannot both create a bill.
  const sessionRef = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  /** Writes the valid rows to the database if anything changed. */
  const save = useCallback(
    (forDate: string, key: string, force = false): Promise<number | null> => {
      clearTimeout(timer.current);
      const run = async () => {
        if (!dirty.current && !force) return idRef.current;
        dirty.current = false;
        const lines = validLines(rowsRef.current);
        // Never create a bill that has nothing in it.
        if (idRef.current === null && lines.length === 0) return null;
        const session = sessionRef.current;
        const id = await saveLines(db, idRef.current, forDate, lines);
        if (keyRef.current === key && sessionRef.current === session) {
          idRef.current = id;
        }
        return id;
      };
      const next = queue.current.then(run, run);
      queue.current = next.catch(() => {});
      return next;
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
    if (reportId === undefined) {
      // New bill: start empty. It is created in the database (with its own
      // number) on the first save that has something in it.
      prevCount.current = 1;
      setRows([blank()]);
      setLoaded(true);
      return () => {
        cancelled = true;
        save(date, loadKey).catch(() => {});
      };
    }
    (async () => {
      try {
        const found = await getReport(db, reportId);
        const items = found ? await listItems(db, found.id) : [];
        if (cancelled) return;
        idRef.current = found?.id ?? null;
        const built = withNextRow(
          items.length > 0
            ? items.map((item) => ({
                key: `row${counter.current++}`,
                name: item.name,
                price: String(item.priceMinor / 100),
                qty: String(item.quantity),
              }))
            : [blank()],
        );
        prevCount.current = built.length; // loading is not a "new row"
        setRows(built);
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

  // Scroll to the bottom whenever a new row appears.
  useEffect(() => {
    if (rows.length > prevCount.current) {
      const id = setTimeout(
        () => scrollRef.current?.scrollToEnd({ animated: true }),
        100,
      );
      prevCount.current = rows.length;
      return () => clearTimeout(id);
    }
    prevCount.current = rows.length;
  }, [rows.length]);

  const change = (key: string, field: Field, value: string) => {
    dirty.current = true;
    setRows((current) =>
      withNextRow(
        current.map((row) => {
          if (row.key !== key) return row;
          const next = { ...row, [field]: value };
          // Name and price entered but no quantity yet: default it to 1.
          // (Not while the user is editing the quantity itself, so it can
          // be cleared and retyped.)
          if (
            field !== "qty" &&
            next.name.trim() !== "" &&
            parsePrice(next.price) !== null &&
            next.qty.trim() === ""
          ) {
            next.qty = "1";
          }
          return next;
        }),
      ),
    );
  };

  const removeRow = (key: string) => {
    dirty.current = true;
    setRows((current) => {
      const next = current.filter((row) => row.key !== key);
      return withNextRow(next.length > 0 ? next : [blank()]);
    });
  };

  const total = validLines(rows).reduce(
    (sum, line) => sum + line.priceMinor * line.quantity,
    0,
  );
  const symbol = CURRENCIES.find(
    (c) => c.value === ORGANIZATION.currency,
  )!.label.split(" ")[0];

  // Empty rows are ignored. Every other row must be complete before the
  // bill can be shared.
  const filledRows = rows.filter((row) => !check(row).empty);
  const allFilledValid =
    filledRows.length > 0 && filledRows.every((row) => check(row).line);
  const canFinish = loaded && busy === null && allFilledValid;

  /** Saves, makes a fresh PDF from the saved lines, then shares or prints it. */
  const finish = async (kind: Exclude<Busy, null>) => {
    if (!allFilledValid) return;
    setBusy(kind);
    try {
      const id = await save(date, loadKey, true);
      const report = id === null ? null : await getReport(db, id);
      if (!report) throw new Error("Report was not saved");
      const items = await listItems(db, report.id);
      if (kind === "share") {
        await sharePdf(ORGANIZATION, report, items);
        setMessage("Bill PDF has been downloaded");
      } else {
        await printPdf(ORGANIZATION, report, items);
        setMessage("Please connect the mobile with printer");
      }
      await markSubmitted(db, report.id);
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

  // Reset starts a brand new bill: the current one is saved as it is and
  // the next entry creates a new bill with a new number.
  const onReset = async () => {
    try {
      await save(date, loadKey);
    } catch {
      setMessage("Could not save the bill");
    }
    sessionRef.current += 1;
    idRef.current = null;
    dirty.current = false;
    prevCount.current = 1;
    setRows([blank()]);
    setMessage("");
  };

  const inputFont = {
    ...theme.fonts.bodyLarge,
    fontSize: 16,
    lineHeight: 22,
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title={"Manage Bill"}
        icon="file-document"
        onBack={onBack}
        onReset={reportId ? undefined : onReset}
      />
      {/* Pinned above the list so the date box is always visible. */}
      <View style={styles.dateBar}>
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
      </View>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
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
                      style={[styles.input, inputFont]}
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
                      style={[styles.input, inputFont]}
                    />
                  </View>
                  <View style={styles.cQty}>
                    <TextInput
                      value={row.qty}
                      onChangeText={(text) => change(row.key, "qty", text)}
                      placeholder="0"
                      placeholderTextColor={colors.textSecondary}
                      keyboardType="number-pad"
                      selectTextOnFocus
                      maxFontSizeMultiplier={1.2}
                      accessibilityLabel="Quantity"
                      style={[styles.input, inputFont]}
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
                      {formatMoney(lineTotal, ORGANIZATION.currency)}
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

          {filledRows.length > 0 && !allFilledValid ? (
            <Text variant="bodyMedium" style={styles.hint}>
              Fill the name, price and quantity in every row to share the bill.
            </Text>
          ) : null}
        </ScrollView>
        {keyboardOpen ? null : (
        <>
        <Divider style={{ height: spacing.xs * 0.5 }} />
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
                {formatMoney(total, ORGANIZATION.currency)}
              </Text>
            </View>
          </View>
                <View style={styles.buttons}>
            <Button
              icon="printer"
              textColor={colors.surface}
              style={[
                styles.print,
                styles.shareButton,
                !canFinish && styles.shareDisabled,
              ]}
              contentStyle={styles.big}
              labelStyle={styles.label}
              disabled={!canFinish}
              loading={busy === "print"}
              onPress={() => finish("print")}
            >
              Print
            </Button>
            <Button
              icon="tray-arrow-down"
              textColor={colors.surface}
              style={[
                styles.share,
                styles.shareButton,
                !canFinish && styles.shareDisabled,
              ]}
              contentStyle={styles.big}
              labelStyle={styles.label}
              disabled={!canFinish}
              loading={busy === "share"}
              onPress={() => finish("share")}
            >
              Download
            </Button>
          </View>
        </View>
        </>
        )}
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

const GRID = "#D1D5DB";

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.md, gap: spacing.md },
  dateBar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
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
  share: { flex: 1, backgroundColor: colors.primary, borderWidth: 2 },
  print: { flex: 1, backgroundColor: colors.secondary, borderWidth: 2 },
  shareDisabled: { opacity: 0.45 },
  shareButton: { borderRadius: 12 },
  label: { fontSize: 18, lineHeight: 20 },
});