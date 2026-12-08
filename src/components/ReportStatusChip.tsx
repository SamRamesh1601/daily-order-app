import { Chip } from "react-native-paper";
import type { ReportStatus } from "../db/reports";
import { colors } from "../theme";

const STYLES = {
  none: { label: "Not started", icon: "clock-outline", background: "#F9FAFB" },
  draft: {
    label: "Draft",
    icon: "pencil-outline",
    background: colors.warningContainer,
  },
  generated: {
    label: "Generated",
    icon: "file-pdf-box",
    background: "#EAF1FF",
  },
  submitted: {
    label: "Submitted",
    icon: "check-circle-outline",
    background: colors.primaryContainer,
  },
};

export function ReportStatusChip({
  status,
}: {
  status: ReportStatus | "none";
}) {
  const { label, icon, background } = STYLES[status];
  return (
    <Chip compact icon={icon} style={{ backgroundColor: background }}>
      {label}
    </Chip>
  );
}
