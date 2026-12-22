import { Document, Page, View, Text, Image, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { join } from "path";
import { db } from "@/lib/db";
import { formatDayString, formatIsraelTime, weekdayHe } from "@/lib/israelTime";
import { PRODUCTION_CHECKS } from "@/lib/production";
// Importing this module also registers the Heebo font used below.
import { PageFooter, pdfSafe, TopBand } from "./renderInspectionPdf";
import { BidiText } from "./bidi";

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
  page: {
    paddingTop: 26,
    paddingHorizontal: 20,
    paddingBottom: 34,
    fontFamily: "Heebo",
    fontSize: 7,
    direction: "rtl",
    textAlign: "right",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 6,
    marginBottom: 9,
    borderBottom: "0.75pt solid #cfd7e6",
  },
  logo: { width: 90, height: 28 },
  title: { fontSize: 17, fontWeight: "bold", color: "#1a2f5e" },
  meta: { fontSize: 8.5, color: "#5b6477", marginTop: 2 },
  block: { marginBottom: 11 },
  table: { borderTop: "0.5pt solid #cfd7e6", borderRight: "0.5pt solid #cfd7e6" },
  row: { flexDirection: "row-reverse" },
  rowAlt: { backgroundColor: "#f6f8fc" },
  cell: {
    flex: 1,
    borderLeft: "0.5pt solid #cfd7e6",
    borderBottom: "0.5pt solid #cfd7e6",
    paddingVertical: 3,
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
    color: "#1a2f5e",
    backgroundColor: "#eaeff9",
    paddingHorizontal: 4,
  },
  headCell: { backgroundColor: "#1a2f5e", color: "#ffffff", fontWeight: "bold", fontSize: 8 },
  headOff: { backgroundColor: "#8b93a3", color: "#ffffff" },
  off: { backgroundColor: "#eceef2", color: "#7b8394" },
  ok: { color: "#2e7d32", fontWeight: "bold", fontSize: 9 },
  notOk: { color: "#c62828", fontWeight: "bold", fontSize: 9, backgroundColor: "#ffe3e6" },
  notes: { marginTop: 4, paddingRight: 2 },
  note: { fontSize: 7.5, marginTop: 1.5, color: "#2b3347" },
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
    label: "מידת המוצר\nאורך (מ״מ)\nרוחב (מ״מ)\nעובי (מ״מ)",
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
        <TopBand />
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
                    <Text key={c.id} style={[styles.cell, styles.headCell, c.inactive ? styles.headOff : {}]}>
                      {c.machine.name}
                    </Text>
                  ))}
                </View>
                {ROWS.map((row, rowIndex) => (
                  <View key={row.label} style={[styles.row, rowIndex % 2 === 1 ? styles.rowAlt : {}]}>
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
                    <BidiText key={i} text={n} style={styles.note} />
                  ))}
                  {round.remarks && <BidiText text={`הערות: ${round.remarks}`} style={styles.note} />}
                </View>
              )}
            </View>
          );
        })}

        <PageFooter lang="he" />
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}
