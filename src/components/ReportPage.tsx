import {
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import type { Organization } from "../db/organization";
import type { Report, ReportItem } from "../db/reports";
import { logoUri } from "../services/logo";
import { colors } from "../theme";
import { formatDate } from "../utils/date";
import { totals } from "../utils/lines";
import { formatMoney } from "../utils/money";

type Props = {
  zoom?: number;
  organization: Organization;
  report: Report;
  items: ReportItem[];
};

// On-screen copy of the A4 page. The real PDF is built separately in services/pdf.ts.
const A4_WIDTH = 595;
const GRID = "#D1D5DB";

export function ReportPage({ organization, report, items, zoom = 1 }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const pageWidth = (screenWidth - 32) * zoom;
  const k = pageWidth / A4_WIDTH; // scales every size so the page looks like A4 at any phone width
  const s = (n: number) => n * k;
  const money = (minor: number) => formatMoney(minor, organization.currency);
  const summary = totals(items);
  const cell = {
    borderWidth: 1,
    borderColor: GRID,
    paddingVertical: s(7),
    paddingHorizontal: s(8),
  };

  return (
    <View
      style={[
        styles.page,
        { width: pageWidth, minHeight: pageWidth * 1.414, padding: s(36) },
      ]}
    >
      <View style={[styles.head, { gap: s(12), paddingBottom: s(12) }]}>
        {organization.logoFile ? (
          <Image
            source={{ uri: logoUri(organization.logoFile) }}
            style={{ width: s(56), height: s(56) }}
            resizeMode="contain"
          />
        ) : null}
        <View style={styles.flex}>
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: "Inter_700Bold",
              fontSize: s(18),
              color: colors.text,
            }}
          >
            {organization.name}
          </Text>
          {organization.address ? (
            <Text
              allowFontScaling={false}
              style={[styles.muted, { fontSize: s(13) }]}
            >
              {organization.address}
            </Text>
          ) : null}
          <Text
            allowFontScaling={false}
            style={[styles.muted, { fontSize: s(13) }]}
          >
            Tel: {organization.contact}
          </Text>
        </View>
      </View>

      <Text
        allowFontScaling={false}
        style={{
          textAlign: "center",
          fontFamily: "Inter_700Bold",
          fontSize: s(20),
          letterSpacing: s(1),
          marginTop: s(20),
          marginBottom: s(14),
          color: colors.text,
        }}
      >
        DAILY ORDER REPORT
      </Text>

      <View style={[styles.meta, { padding: s(10), marginBottom: s(14) }]}>
        <View>
          <Text
            allowFontScaling={false}
            style={[styles.muted, { fontSize: s(12) }]}
          >
            REPORT NUMBER
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: "Inter_700Bold",
              fontSize: s(14),
              color: colors.text,
            }}
          >
            {report.number}
          </Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text
            allowFontScaling={false}
            style={[styles.muted, { fontSize: s(12) }]}
          >
            REPORTING DATE
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: "Inter_700Bold",
              fontSize: s(14),
              color: colors.text,
            }}
          >
            {formatDate(report.date)}
          </Text>
        </View>
      </View>

      <View
        style={{ borderTopWidth: 1, borderLeftWidth: 1, borderColor: GRID }}
      >
        <Row
          k={k}
          header
          cells={["Product", "Price", "Qty", "Total"]}
          cell={cell}
        />
        {items.map((item) => (
          <Row
            key={item.id}
            k={k}
            cell={cell}
            cells={[
              item.name,
              money(item.priceMinor),
              String(item.quantity),
              money(item.priceMinor * item.quantity),
            ]}
          />
        ))}
      </View>

      <View style={[styles.total, { marginTop: s(14), paddingTop: s(10) }]}>
        <View style={styles.flex}>
          <Text
            allowFontScaling={false}
            style={[styles.muted, { fontSize: s(12) }]}
          >
            {summary.types} product types • {summary.quantity} total units
          </Text>
          <Text
            allowFontScaling={false}
            style={{
              fontFamily: "Inter_700Bold",
              fontSize: s(16),
              color: colors.text,
            }}
          >
            GRAND TOTAL
          </Text>
        </View>
        <Text
          allowFontScaling={false}
          style={{
            fontFamily: "Inter_700Bold",
            fontSize: s(26),
            color: colors.text,
          }}
        >
          {money(summary.totalMinor)}
        </Text>
      </View>

      {organization.footer ? (
        <Text
          allowFontScaling={false}
          style={[
            styles.muted,
            styles.foot,
            { fontSize: s(13), marginTop: s(36), paddingTop: s(10) },
          ]}
        >
          {organization.footer}
        </Text>
      ) : null}
    </View>
  );
}

function Row({
  cells,
  cell,
  k,
  header,
}: {
  cells: string[];
  cell: object;
  k: number;
  header?: boolean;
}) {
  const widths = [2.2, 1.3, 0.8, 1.5];
  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: header ? "#F3F4F6" : undefined,
      }}
    >
      {cells.map((text, i) => (
        <View
          key={i}
          style={[
            cell,
            { flex: widths[i], borderTopWidth: 0, borderLeftWidth: 0 },
          ]}
        >
          <Text
            allowFontScaling={false}
            style={{
              fontFamily:
                header || i === 3 ? "Inter_700Bold" : "Inter_400Regular",
              fontSize: 14 * k,
              color: colors.text,
              textAlign: i === 0 ? "left" : "right",
            }}
          >
            {text}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: GRID,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: GRID,
  },
  flex: { flex: 1 },
  muted: { color: colors.textSecondary, fontFamily: "Inter_400Regular" },
  meta: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: colors.border,
  },
  total: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 2,
    borderTopColor: colors.text,
  },
  foot: {
    textAlign: "center",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
