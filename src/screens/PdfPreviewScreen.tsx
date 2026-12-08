import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Dialog,
  Icon,
  Portal,
  Snackbar,
  Surface,
  Text,
} from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppHeader } from "../components/AppHeader";
import { ReportPage } from "../components/ReportPage";
import { useOrganization } from "../context/OrganizationContext";
import {
  getReport,
  listItems,
  markSubmitted,
  Report,
  ReportItem,
} from "../db/reports";
import type { RootStackParamList } from "../navigation/RootNavigator";
import { printPdf, sharePdf } from "../services/pdf";
import { colors, spacing } from "../theme";
import { formatDate } from "../utils/date";

type Busy = "share" | "print" | null;

export function PdfPreviewScreen({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, "PdfPreview">) {
  const { reportId } = route.params;
  const db = useSQLiteContext();
  const { organization } = useOrganization();
  const insets = useSafeAreaInsets();
  const [report, setReport] = useState<Report | null>(null);
  const [items, setItems] = useState<ReportItem[]>([]);
  const [busy, setBusy] = useState<Busy>(null);
  const [dialog, setDialog] = useState<"none" | "confirm" | "done">("none");
  const [message, setMessage] = useState("");
  const [zoomed, setZoomed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getReport(db, reportId), listItems(db, reportId)]).then(
        ([found, rows]) => {
          // Entries were changed after the PDF was made, so it has to be generated again.
          if (found?.status === "draft") {
            navigation.replace("ReportSummary", { reportId });
            return;
          }
          setReport(found);
          setItems(rows);
        },
        () => setMessage("Could not load the report"),
      );
    }, [db, reportId, navigation]),
  );

  const locked = report?.status === "submitted";

  const run = async (kind: Exclude<Busy, null>) => {
    if (!report) return;
    setBusy(kind);
    try {
      if (kind === "share") await sharePdf(organization, report, items);
      else await printPdf(organization, report, items);
    } catch {
      setMessage(
        kind === "share"
          ? "Could not share the PDF. Please try again."
          : "Could not open printing. Please try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const confirm = async () => {
    try {
      const ok = await markSubmitted(db, reportId);
      if (!ok) {
        setDialog("none");
        setMessage("This report cannot be submitted in its current state");
        return;
      }
      setReport((current) =>
        current ? { ...current, status: "submitted" } : current,
      );
      setDialog("done");
    } catch {
      setDialog("none");
      setMessage("Could not save. Please try again.");
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="PDF Preview"
        icon="file-pdf-box"
        onBack={navigation.goBack}
      />
      {!report ? (
        <View style={styles.loading}>
          <ActivityIndicator />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            {locked ? (
              <Surface elevation={0} style={styles.lockedBanner}>
                <Icon
                  source="lock"
                  size={24}
                  color={colors.onPrimaryContainer}
                />
                <Text variant="bodyMedium" style={styles.flex}>
                  Submitted and locked. You can still share or print this PDF.
                </Text>
              </Surface>
            ) : (
              <Button
                icon="pencil"
                mode="text"
                style={styles.edit}
                onPress={() => navigation.navigate("ReportEntry", { reportId })}
              >
                Edit entries
              </Button>
            )}
            <Button
              mode="outlined"
              icon={zoomed ? "magnify-minus" : "magnify-plus"}
              onPress={() => setZoomed((value) => !value)}
            >
              {zoomed ? "Fit page" : "Zoom in"}
            </Button>
            <ScrollView horizontal>
              <ReportPage
                organization={organization}
                report={report}
                items={items}
                zoom={zoomed ? 2 : 1}
              />
            </ScrollView>
            <Text variant="bodySmall" style={styles.note}>
              On-screen copy of the A4 page. Share and Print use the real PDF
              file.
            </Text>
          </ScrollView>

          <View
            style={[
              styles.actions,
              { paddingBottom: spacing.md + insets.bottom },
            ]}
          >
            <View style={styles.row}>
              <Button
                mode="outlined"
                icon="printer"
                style={styles.flex}
                disabled={busy !== null}
                loading={busy === "print"}
                onPress={() => run("print")}
              >
                Print
              </Button>
              <Button
                mode="contained-tonal"
                icon="share-variant"
                style={styles.flex}
                disabled={busy !== null}
                loading={busy === "share"}
                onPress={() => run("share")}
              >
                Share PDF
              </Button>
            </View>
            {!locked ? (
              <Button
                mode="contained"
                icon="check-decagram"
                contentStyle={styles.big}
                onPress={() => setDialog("confirm")}
              >
                Confirm Submission
              </Button>
            ) : (
              <Button
                mode="contained"
                icon="home"
                contentStyle={styles.big}
                onPress={() => navigation.popTo("Main")}
              >
                Back to Home
              </Button>
            )}
          </View>
        </>
      )}

      <Portal>
        <Dialog
          visible={dialog === "confirm"}
          onDismiss={() => setDialog("none")}
        >
          <Dialog.Icon icon="lock-clock" color={colors.warning} size={36} />
          <Dialog.Title style={styles.center}>
            Confirm manual submission?
          </Dialog.Title>
          <Dialog.Content style={styles.dialogBody}>
            <Text variant="bodyMedium" style={styles.center}>
              Have you successfully submitted this daily report to Head Office?
              Once confirmed, this report will be locked and cannot be edited.
            </Text>
            {report ? (
              <Surface elevation={0} style={styles.facts}>
                <Text variant="labelMedium" style={styles.muted}>
                  Report {report.number}
                </Text>
                <Text variant="labelMedium" style={styles.muted}>
                  Date {formatDate(report.date)}
                </Text>
              </Surface>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button icon="close" onPress={() => setDialog("none")}>
              Cancel
            </Button>
            <Button mode="contained" icon="check" onPress={confirm}>
              Confirm Submission
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog
          visible={dialog === "done"}
          onDismiss={() => navigation.popTo("Main")}
        >
          <Dialog.Icon icon="check-circle" color={colors.primary} size={44} />
          <Dialog.Title style={styles.center}>
            Submitted and locked
          </Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium" style={styles.center}>
              {report?.number} is now locked on this device. This only records
              that you submitted it yourself; the app does not send anything to
              Head Office.
            </Text>
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button icon="eye" onPress={() => setDialog("none")}>
              View report
            </Button>
            <Button
              mode="contained"
              icon="home"
              onPress={() => navigation.popTo("Main")}
            >
              Home
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={!!message}
        onDismiss={() => setMessage("")}
        duration={3000}
      >
        {message}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, justifyContent: "center" },
  content: { padding: spacing.lg, gap: spacing.md },
  flex: { flex: 1 },
  edit: { alignSelf: "flex-end" },
  lockedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.primaryContainer,
    borderRadius: 12,
    padding: spacing.md,
  },
  note: { textAlign: "center", color: colors.textSecondary },
  actions: {
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  row: { flexDirection: "row", gap: spacing.md },
  big: { minHeight: 56 },
  dialogActions: { flexWrap: "wrap", gap: spacing.sm },
  center: { textAlign: "center" },
  dialogBody: { gap: spacing.md },
  facts: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.xs,
  },
  muted: { color: colors.textSecondary },
});
