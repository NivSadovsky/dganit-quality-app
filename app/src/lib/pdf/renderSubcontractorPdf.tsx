import { Document, Page, View, Text, Image, StyleSheet, renderToBuffer } from "@react-pdf/renderer";
import { join } from "path";
import { db } from "@/lib/db";
import { storageAbsPath } from "@/lib/storage";
import { formatDayString, weekdayHe } from "@/lib/israelTime";
// Importing this module also registers the Heebo font used below.
import {
  groupPhotosByOrientation,
  PhotosSection,
  pdfSafe,
  SignatureBlock,
} from "./renderInspectionPdf";

export async function getSubcontractorInspectionForPdf(id: string) {
  return db.subcontractorInspection.findUnique({
    where: { id },
    include: {
      subcontractor: true,
      products: { orderBy: { position: "asc" } },
      photos: { orderBy: { order: "asc" } },
    },
  });
}
export type SubcontractorInspectionForPdf = NonNullable<
  Awaited<ReturnType<typeof getSubcontractorInspectionForPdf>>
>;

// react-pdf does not mirror flex rows under rtl, so each row states
// row-reverse explicitly: the number column sits on the right, then the
// product name, the three measurements, their verdict and the visual check
// on the left. The header keeps the logo on the left and the title on the right.
const styles = StyleSheet.create({
  page: { padding: 28, paddingBottom: 40, fontFamily: "Heebo", fontSize: 9, direction: "rtl", textAlign: "right" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "2pt solid #0b2f6b",
    paddingBottom: 8,
    marginBottom: 10,
  },
  logo: { width: 110, height: 35 },
  title: { fontSize: 16, fontWeight: "bold", color: "#0b2f6b" },
  meta: { fontSize: 10, color: "#444", marginTop: 2 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#0b2f6b",
    backgroundColor: "#eef2fb",
    padding: 4,
    marginTop: 10,
    marginBottom: 4,
    textAlign: "right",
  },
  kvGrid: { flexDirection: "row-reverse", flexWrap: "wrap" },
  kvItem: { width: "50%", flexDirection: "row-reverse", paddingVertical: 2, gap: 4 },
  kvFull: { width: "100%", flexDirection: "row-reverse", paddingVertical: 2, gap: 4 },
  kvLabel: { color: "#555", fontWeight: "bold" },
  kvValue: { flexShrink: 1 },
  table: { borderTop: "0.5pt solid #bbb", borderRight: "0.5pt solid #bbb" },
  row: { flexDirection: "row-reverse" },
  cell: {
    flex: 1,
    borderLeft: "0.5pt solid #bbb",
    borderBottom: "0.5pt solid #bbb",
    padding: 3,
    fontSize: 8,
    justifyContent: "center",
  },
  numCell: { flexGrow: 0, flexShrink: 0, flexBasis: 20, textAlign: "center" },
  nameCell: { flexGrow: 2.4, flexBasis: 0, textAlign: "right" },
  dimCell: { textAlign: "center" },
  statusCell: { flexGrow: 1.1, flexBasis: 0, textAlign: "center" },
  visualCell: { flexGrow: 2.6, flexBasis: 0, textAlign: "right" },
  head: { backgroundColor: "#eef2fb", fontWeight: "bold", color: "#0b2f6b" },
  ok: { color: "#2e7d32", fontWeight: "bold" },
  bad: { color: "#c62828", fontWeight: "bold", backgroundColor: "#ffebee" },
  text: { lineHeight: 1.4, textAlign: "right" },
  summary: { marginTop: 6, fontSize: 9, color: "#444" },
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
  const { landscape, portrait } = await groupPhotosByOrientation(
    inspection.photos.map((p) => ({ id: p.id, note: p.note, absPath: storageAbsPath(p.url) }))
  );
  const issues = inspection.products.filter(
    (p) => p.visual === "ISSUE" || p.dimensionsStatus === "NOT_OK"
  ).length;

  const doc = (
    <Document
      title={`דו״ח בדיקת קבלן משנה ${inspection.subcontractor.name} ${formatDayString(inspection.date)}`}
      author="Sadovsky Ltd"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={logoPath} style={styles.logo} />
          <View>
            <Text style={styles.title}>דו״ח בדיקת קבלן משנה</Text>
            <Text style={styles.meta}>
              {pdfSafe(inspection.subcontractor.name)}  ·  {weekdayHe(inspection.date)},{" "}
              {formatDayString(inspection.date)}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>פרטים כלליים</Text>
        <View style={styles.kvGrid}>
          <View style={styles.kvFull}>
            <Text style={styles.kvLabel}>תיאור המוצר:</Text>
            <Text style={styles.kvValue}>{pdfSafe(inspection.productDescription) || "—"}</Text>
          </View>
          <View style={styles.kvItem}>
            <Text style={styles.kvLabel}>קוד פריט:</Text>
            <Text style={styles.kvValue}>{pdfSafe(inspection.itemCode) || "—"}</Text>
          </View>
          <View style={styles.kvItem}>
            <Text style={styles.kvLabel}>שם הבודק/ת:</Text>
            <Text style={styles.kvValue}>{pdfSafe(inspection.inspectorName) || "—"}</Text>
          </View>
          {inspection.generalText && (
            <View style={styles.kvFull}>
              <Text style={styles.kvLabel}>כללי:</Text>
              <Text style={styles.kvValue}>{pdfSafe(inspection.generalText)}</Text>
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>מוצרים</Text>
        <View style={styles.table}>
          <View style={styles.row}>
            <Text style={[styles.cell, styles.numCell, styles.head]}>#</Text>
            <Text style={[styles.cell, styles.nameCell, styles.head]}>שם המוצר</Text>
            <Text style={[styles.cell, styles.dimCell, styles.head]}>אורך (מ״מ)</Text>
            <Text style={[styles.cell, styles.dimCell, styles.head]}>רוחב (מ״מ)</Text>
            <Text style={[styles.cell, styles.dimCell, styles.head]}>עובי (מ״מ)</Text>
            <Text style={[styles.cell, styles.statusCell, styles.head]}>תקינות מידות</Text>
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
                  styles.statusCell,
                  p.dimensionsStatus === "OK" ? styles.ok : {},
                  p.dimensionsStatus === "NOT_OK" ? styles.bad : {},
                ]}
              >
                {p.dimensionsStatus === "OK" ? "תקין" : p.dimensionsStatus === "NOT_OK" ? "לא תקין" : ""}
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.visualCell,
                  p.visual === "OK" ? styles.ok : {},
                  p.visual === "ISSUE" ? styles.bad : {},
                ]}
              >
                {p.visual === "OK" ? "תקין" : p.visual === "ISSUE" ? pdfSafe(p.visualNote) || "לא תקין" : ""}
              </Text>
            </View>
          ))}
        </View>
        <Text style={styles.summary}>
          סה&quot;כ {inspection.products.length} מוצרים
          {issues > 0 ? `  ·  ${issues} עם ממצא` : ""}
        </Text>

        <Text style={styles.sectionTitle}>הערות</Text>
        <Text style={styles.text}>{pdfSafe(inspection.remarks) || "—"}</Text>

        <PhotosSection
          rtl
          landscape={landscape}
          portrait={portrait}
          sectionTitleStyle={styles.sectionTitle}
          sectionTitleText="תמונות"
        />

        <SignatureBlock />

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
