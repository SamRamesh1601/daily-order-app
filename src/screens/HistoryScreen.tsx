import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { Button, FAB, Searchbar, Text } from "react-native-paper";
import { DatePickerModal } from "react-native-paper-dates";
import { AppHeader } from "../components/AppHeader";
import { EmptyState } from "../components/EmptyState";
import { ReportListItem } from "../components/ReportListItem";
import { deleteReportINDB, listReports, ReportStatus, ReportSummary } from "../db/reports";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { colors, spacing } from "../theme";
import { formatDate, fromDateKey, todayKey } from "../utils/date";
import { ORGANIZATION } from "../config";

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
      <AppHeader title={ORGANIZATION.name}  />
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
  icon="popcorn"
  title={
    filtering
      ? "No matching snack reports!"
      : "Your snack shelf is empty!"
  }
  message={
    filtering
      ? "No reports found. Try another search."
      : "Your daily sales journey starts here. Create your first report and keep your business fresh!"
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
              currency={ORGANIZATION.currency}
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

<Button
  mode="contained"
  icon="plus-circle"
  onPress={() => navigation.navigate("NewReport")}
  style={styles.fab}
  contentStyle={styles.fabContent}
  labelStyle={styles.fabLabel}
  buttonColor={colors.primary}
  textColor="#FFFFFF"
  accessibilityLabel="Create new report"
>
  New Report
</Button>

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
    padding: spacing.md,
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
  marginBottom: spacing.xl,
  borderRadius: 30,
  elevation: 6,
  shadowColor: "#000000",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.18,
  shadowRadius: 8,
  alignSelf: 'center',
  width: "80%"
},  

fabContent: {
  height: 56,
  paddingHorizontal: spacing.md,
  flexDirection: "row-reverse",
},

fabLabel: {
  fontSize: 18,
  fontWeight: "700",
  letterSpacing: 0.2,
},

});
