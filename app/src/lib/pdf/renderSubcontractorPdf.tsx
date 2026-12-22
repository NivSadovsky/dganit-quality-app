import {
  Document,
  Page,
  View,
  Text,
  Image,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import { join } from "path";
import { db } from "@/lib/db";
import { storageAbsPath } from "@/lib/storage";
import { BidiText } from "./bidi";
import { formatDayString, weekdayHe } from "@/lib/israelTime";
// Importing this module also registers the Heebo font used below.
import {
  groupPhotosByOrientation,
  PageFooter,
  PhotosSection,
  pdfSafe,
  SignatureBlock,
  TopBand,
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
  page: {
    paddingTop: 30,
    paddingHorizontal: 28,
    paddingBottom: 44,
    fontFamily: "Heebo",
    fontSize: 9,
    direction: "rtl",
    textAlign: "right",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottom: "0.75pt solid #cfd7e6",
    paddingBottom: 9,
    marginBottom: 6,
  },
  logo: { width: 110, height: 35 },
  title: { fontSize: 18, fontWeight: "bold", color: "#1a2f5e" },
  meta: { fontSize: 10, color: "#5b6477", marginTop: 2 },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: "bold",
    color: "#1a2f5e",
    backgroundColor: "#f0f4fb",
    padding: 5,
    marginTop: 12,
    marginBottom: 5,
    textAlign: "right",
  },
  detailsBox: {
    border: "0.5pt solid #cfd7e6",
    borderRadius: 3,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  kvGrid: { flexDirection: "row-reverse", flexWrap: "wrap" },
  kvItem: {
    width: "50%",
    flexDirection: "row-reverse",
    paddingVertical: 3,
    gap: 4,
  },
  kvFull: {
    width: "100%",
    flexDirection: "row-reverse",
    paddingVertical: 3,
    gap: 4,
  },
  kvLabel: { color: "#5b6477", fontWeight: "bold" },
  kvValue: { flexShrink: 1 },
  table: {
    borderTop: "0.5pt solid #cfd7e6",
    borderRight: "0.5pt solid #cfd7e6",
  },
  row: { flexDirection: "row-reverse" },
  rowAlt: { backgroundColor: "#f6f8fc" },
  cell: {
    flex: 1,
    borderLeft: "0.5pt solid #cfd7e6",
    borderBottom: "0.5pt solid #cfd7e6",
    padding: 4,
    fontSize: 8,
    justifyContent: "center",
  },
  numCell: { flexGrow: 0, flexShrink: 0, flexBasis: 22, textAlign: "center" },
  nameCell: { flexGrow: 2.4, flexBasis: 0, textAlign: "right" },
  dimCell: { textAlign: "center" },
  statusCell: { flexGrow: 1.1, flexBasis: 0, textAlign: "center" },
  visualCell: { flexGrow: 2.6, flexBasis: 0, textAlign: "right" },
  head: { backgroundColor: "#1a2f5e", color: "#ffffff", fontWeight: "bold" },
  ok: { color: "#2e7d32", fontWeight: "bold" },
  bad: { color: "#c62828", fontWeight: "bold", backgroundColor: "#ffe3e6" },
  badText: { color: "#c62828", fontWeight: "bold" },
  text: { lineHeight: 1.45, textAlign: "right" },
  summary: { marginTop: 6, fontSize: 9, color: "#5b6477" },
});

export async function renderSubcontractorPdf(
  inspection: SubcontractorInspectionForPdf,
): Promise<Buffer> {
  const logoPath = join(process.cwd(), "public", "logo.png");
  const { landscape, portrait } = await groupPhotosByOrientation(
    // Product photos first, in product order and captioned with the product,
    // then the general photos of the inspection.
    [
      ...inspection.products.flatMap((product, i) =>
        inspection.photos
          .filter((p) => p.productId === product.id)
          .map((p) => ({ ...p, note: [`מוצר ${i + 1}`, product.name].filter(Boolean).join(" · ") })),
      ),
      ...inspection.photos.filter((p) => !p.productId),
    ].map((p) => ({ id: p.id, note: p.note, absPath: storageAbsPath(p.url) })),
  );
  const issues = inspection.products.filter(
    (p) => p.visual === "ISSUE" || p.dimensionsStatus === "NOT_OK",
  ).length;

  const doc = (
    <Document
      title={`דו״ח בדיקת קבלן משנה ${inspection.subcontractor.name} ${formatDayString(inspection.date)}`}
      author="Sadovsky Ltd"
    >
      <Page size="A4" style={styles.page}>
        <TopBand />
        <View style={styles.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={logoPath} style={styles.logo} />
          <View>
            <Text style={styles.title}>דו״ח בדיקת קבלן משנה</Text>
            <Text style={styles.meta}>
              {pdfSafe(inspection.subcontractor.name)} ·{" "}
              {weekdayHe(inspection.date)}, {formatDayString(inspection.date)}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>פרטים כלליים</Text>
        <View style={styles.detailsBox}>
          <View style={styles.kvGrid}>
            <View style={styles.kvItem}>
              <Text style={styles.kvLabel}>שם הבודק/ת</Text>
              <View style={styles.kvValue}>
                <BidiText text={inspection.inspectorName || "—"} />
              </View>
            </View>
            <View style={styles.kvItem}>
              <Text style={styles.kvLabel}>קבלן משנה</Text>
              <View style={styles.kvValue}>
                <BidiText text={inspection.subcontractor.name} />
              </View>
            </View>
            {inspection.generalText && (
              <View style={styles.kvFull}>
                <Text style={styles.kvLabel}>כללי</Text>
                <View style={styles.kvValue}>
                  <BidiText text={inspection.generalText} />
                </View>
              </View>
            )}
          </View>
        </View>

        <Text style={styles.sectionTitle}>מוצרים</Text>
        <View style={styles.table}>
          <View style={styles.row}>
            <Text style={[styles.cell, styles.numCell, styles.head]}>#</Text>
            <Text style={[styles.cell, styles.nameCell, styles.head]}>
              שם המוצר
            </Text>
            <Text style={[styles.cell, styles.dimCell, styles.head]}>
              אורך (מ״מ)
            </Text>
            <Text style={[styles.cell, styles.dimCell, styles.head]}>
              רוחב (מ״מ)
            </Text>
            <Text style={[styles.cell, styles.dimCell, styles.head]}>
              עובי (מ״מ)
            </Text>
            <Text style={[styles.cell, styles.statusCell, styles.head]}>
              תקינות מידות
            </Text>
            <Text style={[styles.cell, styles.visualCell, styles.head]}>
              בדיקה ויזואלית
            </Text>
          </View>
          {inspection.products.map((p, i) => (
            <View
              key={p.id}
              style={[styles.row, i % 2 === 1 ? styles.rowAlt : {}]}
              wrap={false}
            >
              <Text style={[styles.cell, styles.numCell]}>{i + 1}</Text>
              <View style={[styles.cell, styles.nameCell]}>
                <BidiText text={p.name} />
              </View>
              <Text style={[styles.cell, styles.dimCell]}>
                {pdfSafe(p.length)}
              </Text>
              <Text style={[styles.cell, styles.dimCell]}>
                {pdfSafe(p.width)}
              </Text>
              <Text style={[styles.cell, styles.dimCell]}>
                {pdfSafe(p.thickness)}
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.statusCell,
                  p.dimensionsStatus === "OK" ? styles.ok : {},
                  p.dimensionsStatus === "NOT_OK" ? styles.bad : {},
                ]}
              >
                {p.dimensionsStatus === "OK"
                  ? "תקין"
                  : p.dimensionsStatus === "NOT_OK"
                    ? "לא תקין"
                    : ""}
              </Text>
              <View
                style={[
                  styles.cell,
                  styles.visualCell,
                  p.visual === "ISSUE" ? { backgroundColor: "#ffe3e6" } : {},
                ]}
              >
                <BidiText
                  text={p.visual === "OK" ? "תקין" : p.visual === "ISSUE" ? p.visualNote || "לא תקין" : ""}
                  style={p.visual === "OK" ? styles.ok : p.visual === "ISSUE" ? styles.badText : {}}
                />
              </View>
            </View>
          ))}
        </View>
        <Text style={styles.summary}>
          סה&quot;כ {inspection.products.length} מוצרים
          {issues > 0 ? `  ·  ${issues} עם ממצא` : ""}
        </Text>

        <Text style={styles.sectionTitle}>הערות</Text>
        <BidiText text={inspection.remarks || "—"} style={{ lineHeight: 1.45 }} />

        <PhotosSection
          rtl
          landscape={landscape}
          portrait={portrait}
          sectionTitleStyle={styles.sectionTitle}
          sectionTitleText="תמונות"
        />

        <SignatureBlock />

        <PageFooter lang="he" />
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}
