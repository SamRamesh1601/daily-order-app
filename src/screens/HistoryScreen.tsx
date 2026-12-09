import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";
import { Button, Chip, FAB, Searchbar, Text } from "react-native-paper";
import { DatePickerModal } from "react-native-paper-dates";
import { AppHeader } from "../components/AppHeader";
import { EmptyState } from "../components/EmptyState";
import { ReportListItem } from "../components/ReportListItem";
import { useOrganization } from "../context/OrganizationContext";
import { deleteReportINDB, listReports, ReportStatus, ReportSummary } from "../db/reports";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { colors, spacing } from "../theme";
import { formatDate, fromDateKey, todayKey } from "../utils/date";

const STATUSES: {
  value: ReportStatus | "all";
  label: string;
  icon: string;
}[] = [
  { value: "all", label: "All", icon: "format-list-bulleted" },
  { value: "draft", label: "Draft", icon: "pencil-outline" },
  { value: "generated", label: "Generated", icon: "file-pdf-box" },
  {
    value: "submitted",
    label: "Submitted",
    icon: "check-circle-outline",
  },
];

export function HistoryScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const db = useSQLiteContext();
  const { organization } = useOrganization();
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ReportStatus | "all">("all");
  const [dateFilter, setDateFilter] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  useFocusEffect(
    useCallback(() => {
      listReports(db).then(
        (rows) => {
          setReports(rows);
          setFailed(false);
          setLoaded(true);
        },
        () => setFailed(true),
      );
    }, [db]),
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return reports.filter(
      (r) =>
        (status === "all" || r.status === status) &&
        (dateFilter === null || r.date === dateFilter) &&
        (!query ||
          r.number.toLowerCase().includes(query) ||
          r.date.includes(query) ||
          formatDate(r.date).toLowerCase().includes(query)),
    );
  }, [reports, search, status, dateFilter]);

  const filtering =
    search.trim() !== "" || status !== "all" || dateFilter !== null;
  const reset = () => {
    setSearch("");
    setStatus("all");
    setDateFilter(null);
  };

  const open = (report: ReportSummary) =>
    navigation.navigate("ReportEntry", { reportId: report.id });

  const deleteReport = (report: ReportSummary) => {
    const id = report.id
    deleteReportINDB(db,id)
   setReports((prev) => {
    return prev.filter((item) => item.id !== id)
   });
  }

  return (
    <View style={styles.screen}>
      <AppHeader title="RPC Snacks" />
      <View style={styles.filters}>
        <Searchbar
          placeholder="Search date or words"
          value={search}
          onChangeText={setSearch}
        />
        {/* <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <Chip
            icon="calendar"
            selected={dateFilter !== null}
            onPress={() => setPicking(true)}
            onClose={dateFilter ? () => setDateFilter(null) : undefined}
          >
            {dateFilter ? formatDate(dateFilter) : "Pick date"}
          </Chip>
          {STATUSES.map((s) => (
            <Chip
              key={s.value}
              icon={s.icon}
              selected={status === s.value}
              showSelectedCheck={false}
              onPress={() => setStatus(s.value)}
            >
              {s.label}
            </Chip>
          ))}
        </ScrollView> */}
      </View>

      {failed ? (
        <EmptyState
          icon="alert-circle-outline"
          title="Could not load reports"
          message="Close the app and open it again."
        />
      ) : loaded && filtered.length === 0 ? (
        <View style={styles.flex}>
          <EmptyState
            icon="receipt-text-outline"
            title={filtering ? "No matching reports" : "No reports yet"}
            message={
              filtering
                ? "Try a different search, date or status."
                : "Tap the + button to create your first daily report."
            }
          />
          {filtering ? (
            <Button icon="filter-remove" style={styles.reset} onPress={reset}>
              Clear filters
            </Button>
          ) : null}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(report) => String(report.id)}
          renderItem={({ item }) => (
            <ReportListItem
              report={item}
              currency={organization.currency}
              onPress={() => open(item)}
              onDelete={() => deleteReport(item)}
            />
          )}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text variant="labelMedium" style={styles.count}>
              {filtered.length} {filtered.length === 1 ? "report" : "reports"}
            </Text>
          }
        />
      )}

        <FAB
            icon="plus"
            size="medium"
            color="#FFFFFF"
            accessibilityLabel="New invoice"
            style={styles.fab}
            onPress={() =>
              navigation.navigate("NewReport")
            }
          />

      <DatePickerModal
        locale="en"
        mode="single"
        label="Filter by report date"
        visible={picking}
        date={fromDateKey(dateFilter ?? todayKey())}
        onDismiss={() => setPicking(false)}
        onConfirm={({ date }) => {
          setPicking(false);
          if (date) setDateFilter(todayKey(date));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  filters: {
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  chips: { gap: spacing.sm },
  list: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl + spacing.lg,
    gap: spacing.sm,
  },
  count: { color: colors.textSecondary, marginBottom: spacing.xs },
  reset: { alignSelf: "center", marginBottom: spacing.xxl },
fab: {
  position: "absolute",
  right: spacing.xl,
  bottom: spacing.xl,
  backgroundColor: colors.primary,
},

});
