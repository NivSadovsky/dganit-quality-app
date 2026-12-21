import { Document, Page, View, Text, Image, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { join } from "path";
import { db } from "@/lib/db";
import { formatDayString, formatIsraelTime, weekdayHe } from "@/lib/israelTime";
import { PRODUCTION_CHECKS } from "@/lib/production";
// Importing this module also registers the Heebo font used below.
import { pdfSafe } from "./renderInspectionPdf";

export async function getProductionDayForPdf(dayId: string) {
  return db.productionDay.findUnique({
    where: { id: dayId },
    include: {
      rounds: {
        orderBy: { number: "asc" },
        include: {
          createdBy: { select: { name: true } },
          checks: { include: { machine: true }, orderBy: { machine: { order: "asc" } } },
        },
      },
    },
  });
}
export type ProductionDayForPdf = NonNullable<Awaited<ReturnType<typeof getProductionDayForPdf>>>;
type Check = ProductionDayForPdf["rounds"][number]["checks"][number];

// react-pdf does not mirror flex rows under rtl, so every row of the Hebrew
// sheet states row-reverse: the label column and the first machine (US01)
// sit on the right, as in Dganit's RTL Excel sheet.
const styles = StyleSheet.create({
  page: { padding: 20, fontFamily: "Heebo", fontSize: 7, direction: "rtl", textAlign: "right" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "2pt solid #0b2f6b",
    paddingBottom: 6,
    marginBottom: 8,
  },
  logo: { width: 90, height: 28 },
  title: { fontSize: 14, fontWeight: "bold", color: "#0b2f6b" },
  meta: { fontSize: 8, color: "#555" },
  block: { marginBottom: 10 },
  table: { borderTop: "0.5pt solid #bbb", borderRight: "0.5pt solid #bbb" },
  row: { flexDirection: "row-reverse" },
  cell: {
    flex: 1,
    borderLeft: "0.5pt solid #bbb",
    borderBottom: "0.5pt solid #bbb",
    paddingVertical: 2,
    paddingHorizontal: 1.5,
    textAlign: "center",
    justifyContent: "center",
  },
  labelCell: {
    // Fixed width: `flex: 0` would zero flexBasis, which wins over `width`.
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 84,
    textAlign: "right",
    fontWeight: "bold",
    backgroundColor: "#f4f6fb",
    paddingHorizontal: 3,
  },
  headCell: { backgroundColor: "#eef2fb", fontWeight: "bold", color: "#0b2f6b" },
  off: { backgroundColor: "#ececec", color: "#777" },
  ok: { color: "#2e7d32", fontWeight: "bold", fontSize: 9 },
  notOk: { color: "#c62828", fontWeight: "bold", fontSize: 9, backgroundColor: "#ffebee" },
  notes: { marginTop: 3 },
  note: { fontSize: 7.5, marginTop: 1.5 },
  footer: {
    position: "absolute",
    bottom: 10,
    left: 20,
    right: 20,
    fontSize: 7,
    color: "#999",
    textAlign: "center",
  },
});

type RowDef = { label: string; value: (c: Check) => string; state?: (c: Check) => string | null };

const ROWS: RowDef[] = [
  { label: "עובדת", value: (c) => (c.inactive ? "לא פעיל" : (c.workerName ?? "")) },
  { label: "שעה", value: (c) => (c.inactive ? "" : formatIsraelTime(c.checkedAt)) },
  { label: "סוג בד", value: (c) => (c.inactive ? "" : (c.fabricType ?? "")) },
  ...PRODUCTION_CHECKS.map(
    (p): RowDef => ({
      label: p.label,
      value: (c) => (c.inactive ? "" : c[p.key] === "OK" ? "V" : c[p.key] === "NOT_OK" ? "X" : ""),
      state: (c) => (c.inactive ? null : c[p.key]),
    })
  ),
  {
    // Same stacked layout as the paper sheet: the label lists the three
    // measurements and the values sit under it, one per line.
    label: "מידת המוצר\nאורך\nרוחב\nעובי",
    value: (c) => {
      if (c.inactive) return "";
      const parts = [c.length, c.width, c.thickness];
      return parts.every((p) => !p) ? "" : "\n" + parts.map((p) => p ?? "–").join("\n");
    },
  },
];

export async function renderProductionDayPdf(day: ProductionDayForPdf): Promise<Buffer> {
  const logoPath = join(process.cwd(), "public", "logo.png");
  const inspectors = [...new Set(day.rounds.map((r) => r.createdBy.name))].join(", ");

  const doc = (
    <Document title={`בדיקות ייצור ${formatDayString(day.date)}`} author="Sadovsky Ltd">
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.header} fixed>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={logoPath} style={styles.logo} />
          <View>
            <Text style={styles.title}>דוח בדיקות ייצור</Text>
            <Text style={styles.meta}>
              {weekdayHe(day.date)}, {formatDayString(day.date)}
              {inspectors ? `  ·  שם הבודקת: ${pdfSafe(inspectors)}` : ""}
            </Text>
          </View>
        </View>

        {day.rounds.map((round) => {
          const notes: string[] = [];
          for (const c of round.checks) {
            if (c.inactive) continue;
            for (const p of PRODUCTION_CHECKS) {
              const note = c[p.noteKey];
              if (c[p.key] === "NOT_OK" && note) notes.push(`מכונה ${c.machine.name} · ${p.label}: ${note}`);
            }
          }
          return (
            <View key={round.id} style={styles.block} wrap={false}>
              <View style={[styles.table]}>
                <View style={styles.row}>
                  <Text style={[styles.cell, styles.labelCell, styles.headCell]}>בדיקה {round.number}</Text>
                  {round.checks.map((c) => (
                    <Text key={c.id} style={[styles.cell, styles.headCell, c.inactive ? styles.off : {}]}>
                      {c.machine.name}
                    </Text>
                  ))}
                </View>
                {ROWS.map((row) => (
                  <View key={row.label} style={styles.row}>
                    <Text style={[styles.cell, styles.labelCell]}>{row.label}</Text>
                    {round.checks.map((c) => {
                      const state = row.state?.(c);
                      return (
                        <Text
                          key={c.id}
                          style={[
                            styles.cell,
                            c.inactive ? styles.off : {},
                            state === "OK" ? styles.ok : {},
                            state === "NOT_OK" ? styles.notOk : {},
                          ]}
                        >
                          {pdfSafe(row.value(c))}
                        </Text>
                      );
                    })}
                  </View>
                ))}
              </View>
              {(notes.length > 0 || round.remarks) && (
                <View style={styles.notes}>
                  {notes.map((n, i) => (
                    <Text key={i} style={styles.note}>
                      {pdfSafe(n)}
                    </Text>
                  ))}
                  {round.remarks && (
                    <Text style={styles.note}>הערות: {pdfSafe(round.remarks)}</Text>
                  )}
                </View>
              )}
            </View>
          );
        })}

        <Text
          style={styles.footer}
          render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
          fixed
        />
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}
