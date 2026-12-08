import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import {
  CompositeNavigationProp,
  useFocusEffect,
  useNavigation,
} from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { AppState, FlatList, StyleSheet, View } from "react-native";
import {
  Appbar,
  Avatar,
  Button,
  Icon,
  Surface,
  Text,
} from "react-native-paper";
import { ReportListItem } from "../components/ReportListItem";
import { ReportStatusChip } from "../components/ReportStatusChip";
import { SummaryCard } from "../components/SummaryCard";
import { useOrganization } from "../context/OrganizationContext";
import { listReports, ReportSummary } from "../db/reports";
import type { MainTabParamList } from "../navigation/MainTabs";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { logoUri } from "../services/logo";
import { colors, spacing } from "../theme";
import { RECENT_LIMIT, summarizeDashboard } from "../utils/dashboard";
import { formatLongDate, todayKey } from "../utils/date";
import { formatMoney } from "../utils/money";

const TODAY_STATES = {
  none: {
    title: "No report created today",
    action: "Create Daily Report",
    icon: "plus-circle",
  },
  draft: {
    title: "Draft in progress",
    action: "Resume Draft Report",
    icon: "file-document-edit",
  },
  generated: {
    title: "PDF generated",
    action: "Preview & Share PDF",
    icon: "share-variant",
  },
  submitted: {
    title: "Marked as submitted",
    action: "View Locked Report",
    icon: "lock",
  },
};

export function DashboardScreen() {
  const navigation =
    useNavigation<
      CompositeNavigationProp<
        BottomTabNavigationProp<MainTabParamList>,
        NativeStackNavigationProp<RootStackParamList>
      >
    >();
  const db = useSQLiteContext();
  const { organization } = useOrganization();
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [today, setToday] = useState(todayKey);
  const [showAll, setShowAll] = useState(false);
  const [failed, setFailed] = useState(false);

  // Reload when the tab is opened or the app returns, so the date and totals stay current.
  useFocusEffect(
    useCallback(() => {
      const load = () => {
        setToday(todayKey());
        listReports(db).then(
          (rows) => {
            setReports(rows);
            setFailed(false);
          },
          () => setFailed(true),
        );
      };
      load();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") load();
      });
      return () => subscription.remove();
    }, [db]),
  );

  // Drafts open in the editor; generated and submitted reports open in the PDF preview.
  const openReport = (report: ReportSummary) =>
    report.status === "draft"
      ? navigation.navigate("ReportEntry", { reportId: report.id })
      : navigation.navigate("PdfPreview", { reportId: report.id });

  const { todayReport, previous, monthCount, monthSubmitted } =
    summarizeDashboard(reports, today);
  const status = todayReport?.status ?? "none";
  const state = TODAY_STATES[status];
  const initials = organization.name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <View style={styles.screen}>
      <Appbar.Header elevated>
        <View style={styles.avatar}>
          {organization.logoFile ? (
            <Avatar.Image
              size={40}
              source={{ uri: logoUri(organization.logoFile) }}
            />
          ) : (
            <Avatar.Text size={40} label={initials} />
          )}
        </View>
        <Appbar.Content
          title={
            <View>
              <Text variant="titleMedium" numberOfLines={1}>
                {organization.name}
              </Text>
              <Text variant="bodySmall" style={styles.muted}>
                {formatLongDate(today)}
              </Text>
            </View>
          }
        />
      </Appbar.Header>

      <FlatList
        data={showAll ? previous : previous.slice(0, RECENT_LIMIT)}
        keyExtractor={(report) => String(report.id)}
        renderItem={({ item }) => (
          <ReportListItem
            report={item}
            currency={organization.currency}
            onPress={() => openReport(item)}
          />
        )}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            {failed ? (
              <Text style={styles.error}>
                Could not load reports. Reopen the app.
              </Text>
            ) : null}
            <Surface elevation={1} style={styles.card}>
              <View style={styles.cardTop}>
                <ReportStatusChip status={status} />
                <View style={styles.flex}>
                  <Text variant="labelMedium" style={styles.muted}>
                    Today's report
                  </Text>
                  <Text variant="titleLarge">{state.title}</Text>
                  {todayReport ? (
                    <Text variant="bodySmall" style={styles.muted}>
                      {todayReport.number} • {todayReport.productCount} products
                      • {todayReport.totalQuantity} units
                    </Text>
                  ) : null}
                </View>
              </View>
              <View>
                <Text variant="labelSmall" style={styles.muted}>
                  Grand total
                </Text>
                <Text variant="headlineMedium">
                  {formatMoney(
                    todayReport?.totalMinor ?? 0,
                    organization.currency,
                  )}
                </Text>
              </View>
              <Button
                mode="contained"
                icon={state.icon}
                contentStyle={styles.button}
                onPress={() =>
                  todayReport && status !== "draft"
                    ? openReport(todayReport)
                    : navigation.navigate("NewReport")
                }
              >
                {state.action}
              </Button>
            </Surface>
            <View style={styles.summaries}>
              <SummaryCard
                icon="calendar-month"
                label="This month"
                value={monthCount}
                caption="Total reports"
              />
              <SummaryCard
                icon="check-circle"
                label="Submitted"
                value={monthSubmitted}
                caption="This month"
              />
            </View>
            <View style={styles.heading}>
              <Icon source="history" size={24} color={colors.primary} />
              <Text variant="titleMedium">Recent Activity</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text style={[styles.muted, styles.empty]}>
            No earlier reports yet.
          </Text>
        }
        ListFooterComponent={
          previous.length > RECENT_LIMIT ? (
            <Button
              mode="outlined"
              icon={showAll ? "chevron-up" : "chevron-down"}
              onPress={() => setShowAll((value) => !value)}
            >
              {showAll ? "Show less" : `Show all (${previous.length})`}
            </Button>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  avatar: { marginLeft: spacing.md, marginRight: spacing.xs },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl + spacing.lg,
    gap: spacing.sm,
  },
  header: { gap: spacing.lg, marginBottom: spacing.xs },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  cardTop: { alignItems: "flex-start", gap: spacing.sm },
  heading: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  flex: { alignSelf: "stretch", gap: spacing.xs },
  summaries: { flexDirection: "row", gap: spacing.md },
  button: { minHeight: 56 },
  muted: { color: colors.textSecondary },
  error: { color: colors.error },
  empty: { textAlign: "center", paddingVertical: spacing.lg },
});
