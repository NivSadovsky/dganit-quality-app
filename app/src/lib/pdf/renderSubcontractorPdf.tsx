import { Document, Page, View, Text, Image, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { join } from "path";
import { db } from "@/lib/db";
import { formatDayString, weekdayHe } from "@/lib/israelTime";
// Importing this module also registers the Heebo font used below.
import { pdfSafe } from "./renderInspectionPdf";

export async function getSubcontractorInspectionForPdf(id: string) {
  return db.subcontractorInspection.findUnique({
    where: { id },
    include: {
      subcontractor: true,
      createdBy: { select: { name: true } },
      products: { orderBy: { position: "asc" } },
    },
  });
}
export type SubcontractorInspectionForPdf = NonNullable<
  Awaited<ReturnType<typeof getSubcontractorInspectionForPdf>>
>;

// react-pdf does not mirror flex rows under rtl, so each row states
// row-reverse explicitly: the number column sits on the right, then the
// product name, the three measurements and the visual check on the left.
const styles = StyleSheet.create({
  page: { padding: 28, fontFamily: "Heebo", fontSize: 9, direction: "rtl", textAlign: "right" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "2pt solid #0b2f6b",
    paddingBottom: 8,
    marginBottom: 12,
  },
  logo: { width: 110, height: 35 },
  title: { fontSize: 16, fontWeight: "bold", color: "#0b2f6b" },
  meta: { fontSize: 10, color: "#444", marginTop: 2 },
  table: { borderTop: "0.5pt solid #bbb", borderRight: "0.5pt solid #bbb" },
  row: { flexDirection: "row-reverse" },
  cell: {
    flex: 1,
    borderLeft: "0.5pt solid #bbb",
    borderBottom: "0.5pt solid #bbb",
    padding: 4,
    justifyContent: "center",
  },
  numCell: { flexGrow: 0, flexShrink: 0, flexBasis: 26, textAlign: "center" },
  nameCell: { flexGrow: 3, flexBasis: 0, textAlign: "right" },
  dimCell: { textAlign: "center" },
  visualCell: { flexGrow: 4, flexBasis: 0, textAlign: "right" },
  head: { backgroundColor: "#eef2fb", fontWeight: "bold", color: "#0b2f6b" },
  ok: { color: "#2e7d32", fontWeight: "bold" },
  issue: { color: "#c62828", backgroundColor: "#ffebee" },
  summary: { marginTop: 10, fontSize: 9, color: "#444" },
  footer: {
    position: "absolute",
    bottom: 14,
    left: 28,
    right: 28,
    fontSize: 8,
    color: "#999",
    textAlign: "center",
  },
});

export async function renderSubcontractorPdf(
  inspection: SubcontractorInspectionForPdf
): Promise<Buffer> {
  const logoPath = join(process.cwd(), "public", "logo.png");
  const issues = inspection.products.filter((p) => p.visual === "ISSUE").length;

  const doc = (
    <Document
      title={`בדיקת קבלן משנה ${inspection.subcontractor.name} ${formatDayString(inspection.date)}`}
      author="Sadovsky Ltd"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={logoPath} style={styles.logo} />
          <View>
            <Text style={styles.title}>בדיקת קבלן משנה: {pdfSafe(inspection.subcontractor.name)}</Text>
            <Text style={styles.meta}>
              {weekdayHe(inspection.date)}, {formatDayString(inspection.date)}  ·  שם הבודק/ת:{" "}
              {pdfSafe(inspection.createdBy.name)}
            </Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.row}>
            <Text style={[styles.cell, styles.numCell, styles.head]}>#</Text>
            <Text style={[styles.cell, styles.nameCell, styles.head]}>שם המוצר</Text>
            <Text style={[styles.cell, styles.dimCell, styles.head]}>אורך</Text>
            <Text style={[styles.cell, styles.dimCell, styles.head]}>רוחב</Text>
            <Text style={[styles.cell, styles.dimCell, styles.head]}>עובי</Text>
            <Text style={[styles.cell, styles.visualCell, styles.head]}>בדיקה ויזואלית</Text>
          </View>
          {inspection.products.map((p, i) => (
            <View key={p.id} style={styles.row} wrap={false}>
              <Text style={[styles.cell, styles.numCell]}>{i + 1}</Text>
              <Text style={[styles.cell, styles.nameCell]}>{pdfSafe(p.name)}</Text>
              <Text style={[styles.cell, styles.dimCell]}>{pdfSafe(p.length)}</Text>
              <Text style={[styles.cell, styles.dimCell]}>{pdfSafe(p.width)}</Text>
              <Text style={[styles.cell, styles.dimCell]}>{pdfSafe(p.thickness)}</Text>
              <Text
                style={[
                  styles.cell,
                  styles.visualCell,
                  p.visual === "OK" ? styles.ok : {},
                  p.visual === "ISSUE" ? styles.issue : {},
                ]}
              >
                {p.visual === "OK" ? "תקין" : p.visual === "ISSUE" ? pdfSafe(p.visualNote) || "לא תקין" : ""}
              </Text>
            </View>
          ))}
        </View>

        <Text style={styles.summary}>
          סה&quot;כ {inspection.products.length} מוצרים
          {issues > 0 ? `  ·  ${issues} עם ממצא בבדיקה הוויזואלית` : ""}
        </Text>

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
