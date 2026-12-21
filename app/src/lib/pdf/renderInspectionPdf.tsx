import {
  Document,
  Page,
  View,
  Text,
  Image,
  Font,
  StyleSheet,
  Svg,
  Path,
  renderToBuffer,
} from "@react-pdf/renderer";
import { join } from "path";
import type { Style } from "@react-pdf/types";
import { imageSizeFromFile } from "image-size/fromFile";
import type { InspectionFull } from "@/lib/inspections";
import { storageAbsPath } from "@/lib/storage";
import { BidiText } from "./bidi";
import {
  CHECK_SECTION_LABELS_HE,
  CHECK_ROW_LABELS_EN,
  CHECK_RESULT_LABELS_EN,
  CHECK_RESULT_LABELS_HE,
  SEVERITY_LABELS_HE,
  SEVERITY_LABELS_EN,
  colorLabelEn,
  MEASUREMENT_COLUMNS,
  type CheckSection,
  type ProductType,
} from "@/lib/constants";

const FONTS_DIR = join(process.cwd(), "src/lib/pdf/fonts");

Font.register({
  family: "Heebo",
  fonts: [
    { src: join(FONTS_DIR, "Heebo-Regular.ttf"), fontWeight: "normal" },
    { src: join(FONTS_DIR, "Heebo-Bold.ttf"), fontWeight: "bold" },
  ],
});

const styles = StyleSheet.create({
  page: { padding: 28, fontFamily: "Heebo", fontSize: 9, direction: "rtl", textAlign: "right" },
  pageEn: { padding: 28, fontFamily: "Heebo", fontSize: 9, direction: "ltr", textAlign: "left" },
  // English header: children are [logo, title]; row-reverse puts the logo on
  // the right and the title on the left (mirror image of the Hebrew page).
  headerRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    borderBottom: "2pt solid #1a2f5e",
    paddingBottom: 8,
  },
  // react-pdf (as of 4.5) does NOT mirror flexDirection under direction:
  // "rtl" — "row" always puts the first child on the left, "row-reverse" on
  // the right (verified by measuring rendered x positions). So the Hebrew
  // report states row-reverse explicitly wherever the first child (first
  // table column, first detail, first photo) must sit on the right. The
  // Hebrew header's children are [logo, title] with plain "row": logo left,
  // title right.
  headerRowRtl: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    borderBottom: "2pt solid #1a2f5e",
    paddingBottom: 8,
  },
  logo: { width: 110, height: 35 },
  topBand: { position: "absolute", top: 0, left: 0, right: 0, height: 7, backgroundColor: "#1a2f5e" },
  title: { fontSize: 18, fontWeight: "bold", color: "#1a2f5e" },
  meta: { fontSize: 9.5, color: "#5b6477", textAlign: "right", marginTop: 2 },
  metaEn: { fontSize: 9.5, color: "#5b6477", textAlign: "left", marginTop: 2 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#1a2f5e",
    backgroundColor: "#f0f4fb",
    padding: 5,
    marginTop: 12,
    marginBottom: 4,
    textAlign: "right",
  },
  sectionTitleEn: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#1a2f5e",
    backgroundColor: "#f0f4fb",
    padding: 5,
    marginTop: 12,
    marginBottom: 4,
    textAlign: "left",
  },
  kvGrid: { flexDirection: "row", flexWrap: "wrap" },
  kvGridRtl: { flexDirection: "row-reverse", flexWrap: "wrap" },
  kvItem: { width: "50%", flexDirection: "row", paddingVertical: 2, gap: 4 },
  kvItemRtl: { width: "50%", flexDirection: "row-reverse", paddingVertical: 2, gap: 4 },
  kvLabel: { color: "#555", fontWeight: "bold" },
  kvValue: { flexShrink: 1 },
  table: { borderTop: "0.5pt solid #cfd7e6", borderLeft: "0.5pt solid #cfd7e6" },
  tr: { flexDirection: "row" },
  trRtl: { flexDirection: "row-reverse" },
  th: {
    flex: 1,
    borderRight: "0.5pt solid #cfd7e6",
    borderBottom: "0.5pt solid #cfd7e6",
    backgroundColor: "#e6ecf8",
    padding: 4,
    fontWeight: "bold",
    color: "#1a2f5e",
    textAlign: "right",
  },
  thEn: {
    flex: 1,
    borderRight: "0.5pt solid #cfd7e6",
    borderBottom: "0.5pt solid #cfd7e6",
    backgroundColor: "#e6ecf8",
    padding: 4,
    fontWeight: "bold",
    color: "#1a2f5e",
    textAlign: "left",
  },
  tdOk: { backgroundColor: "#e8f5e9", textAlign: "center", fontWeight: "bold", color: "#2e7d32" },
  tdNotOk: { backgroundColor: "#ffebee", textAlign: "center", fontWeight: "bold", color: "#c62828" },
  tdNa: { backgroundColor: "#f4f4f5", textAlign: "center", fontWeight: "bold", color: "#71717a" },
  td: {
    flex: 1,
    borderRight: "0.5pt solid #cfd7e6",
    borderBottom: "0.5pt solid #cfd7e6",
    padding: 5,
    textAlign: "right",
  },
  tdEn: {
    flex: 1,
    borderRight: "0.5pt solid #cfd7e6",
    borderBottom: "0.5pt solid #cfd7e6",
    padding: 5,
    textAlign: "left",
  },
  tdLabel: { flex: 2 },
  conclusions: { marginTop: 4, lineHeight: 1.4, textAlign: "right" },
  conclusionsEn: { marginTop: 4, lineHeight: 1.4, textAlign: "left" },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  photoGridRtl: { flexDirection: "row-reverse", flexWrap: "wrap", gap: 8, marginTop: 4 },
  photoGroupGap: { height: 14, width: "100%" },
  photoBoxLandscape: { width: 170 },
  photoLandscape: { width: 170, height: 128, objectFit: "contain" },
  photoBoxPortrait: { width: 120 },
  photoPortrait: { width: 120, height: 170, objectFit: "contain" },
  photoNote: { fontSize: 8, color: "#555", marginTop: 2 },
  footer: {
    position: "absolute",
    bottom: 14,
    left: 28,
    right: 28,
    fontSize: 8,
    color: "#8a94a8",
    textAlign: "center",
  },
  footerRow: {
    position: "absolute",
    bottom: 14,
    left: 28,
    right: 28,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#8a94a8",
    borderTop: "0.5pt solid #d9dfeb",
    paddingTop: 5,
  },
  footerRowEn: {
    position: "absolute",
    bottom: 14,
    left: 28,
    right: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#8a94a8",
    borderTop: "0.5pt solid #d9dfeb",
    paddingTop: 5,
  },

  signatureBlock: { marginTop: 18, alignItems: "center" },
  signatureRule: { width: 150, borderTop: "0.75pt solid #9aa6bf", marginTop: 2, marginBottom: 5 },
  signatureName: { fontSize: 9, fontWeight: "bold", color: "#222", textAlign: "center" },
  signatureTitle: { fontSize: 8, color: "#555", textAlign: "center" },
  signatureLogo: { width: 77, height: 24, marginTop: 4 },
});

const CHECK_SECTIONS: CheckSection[] = ["PACKAGING", "VISUAL", "PRODUCT"];

// @react-pdf/renderer's bidi engine misorders Latin/digit runs that touch
// Hebrew letters with no space between them (e.g. "X80שניב" renders as
// "שניבX80" instead of staying put) — insert a space at each such boundary.
// Confirmed via isolated render tests; not needed for the on-screen HTML
// (the browser's own bidi implementation handles the ungapped form fine).
export function pdfSafe(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/([֐-׿])([A-Za-z0-9])/g, "$1 $2")
    .replace(/([A-Za-z0-9])([֐-׿])/g, "$1 $2");
}

function formatDate(d: Date) {
  return new Intl.DateTimeFormat("he-IL").format(d);
}

// The minimum a photo needs to be laid out — shared with other reports.
export type PhotoWithPath = { id: string; note: string | null; absPath: string };

// Grouped landscape-then-portrait (with a full-row gap between the two
// groups) so photos of the same shape line up together instead of an
// uneven mix — landscape photos get a wide/short box, portrait photos a
// narrow/tall one, both using objectFit "contain" so the full photo shows
// instead of being center-cropped to fill a fixed square.
export async function groupPhotosByOrientation(
  photos: PhotoWithPath[]
): Promise<{ landscape: PhotoWithPath[]; portrait: PhotoWithPath[] }> {
  const landscape: PhotoWithPath[] = [];
  const portrait: PhotoWithPath[] = [];
  for (const photo of photos) {
    let isLandscape = true;
    try {
      const { width, height } = await imageSizeFromFile(photo.absPath);
      isLandscape = width >= height;
    } catch {
      // Unreadable dimensions (e.g. file missing) — default to landscape.
    }
    (isLandscape ? landscape : portrait).push(photo);
  }
  return { landscape, portrait };
}

export function PhotosSection({
  landscape,
  portrait,
  sectionTitleStyle,
  sectionTitleText,
  rtl,
}: {
  rtl?: boolean;
  landscape: PhotoWithPath[];
  portrait: PhotoWithPath[];
  sectionTitleStyle: Style;
  sectionTitleText: string;
}) {
  if (landscape.length === 0 && portrait.length === 0) return null;
  return (
    <View>
      <Text style={sectionTitleStyle}>{sectionTitleText}</Text>
      {landscape.length > 0 && (
        <View style={rtl ? styles.photoGridRtl : styles.photoGrid}>
          {landscape.map((p) => (
            <View key={p.id} style={styles.photoBoxLandscape} wrap={false}>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image src={p.absPath} style={styles.photoLandscape} />
              {p.note &&
                (rtl ? (
                  <BidiText text={p.note} style={styles.photoNote} />
                ) : (
                  <Text style={styles.photoNote}>{pdfSafe(p.note)}</Text>
                ))}
            </View>
          ))}
        </View>
      )}
      {landscape.length > 0 && portrait.length > 0 && <View style={styles.photoGroupGap} />}
      {portrait.length > 0 && (
        <View style={rtl ? styles.photoGridRtl : styles.photoGrid}>
          {portrait.map((p) => (
            <View key={p.id} style={styles.photoBoxPortrait} wrap={false}>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image src={p.absPath} style={styles.photoPortrait} />
              {p.note &&
                (rtl ? (
                  <BidiText text={p.note} style={styles.photoNote} />
                ) : (
                  <Text style={styles.photoNote}>{pdfSafe(p.note)}</Text>
                ))}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// Company line + page number, repeated on every page. Two separate texts: a
// single string mixing Hebrew with "1 / 2" can reorder the numbers under rtl.
export function PageFooter({ lang }: { lang: "he" | "en" }) {
  return (
    <View fixed style={lang === "he" ? styles.footerRow : styles.footerRowEn}>
      <Text>{lang === "he" ? "סדובסקי · איכות ובקלות" : "Sadovsky · Quality Control"}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  );
}

// The thin navy band at the very top of every page — the report's letterhead.
export function TopBand() {
  return <View fixed style={styles.topBand} />;
}

export function SignatureBlock() {
  const logoPath = join(process.cwd(), "public", "logo.png");
  return (
    <View style={styles.signatureBlock} wrap={false}>
      <Svg width={120} height={31} viewBox="0 0 140 36">
        <Path
          d="M6,26 C14,6 20,32 28,16 C34,4 40,30 48,14 C54,4 58,26 66,18 C72,12 76,24 84,14 C90,6 94,22 102,16 C108,12 112,20 120,10 C124,6 128,14 134,8"
          stroke="#1a2f5e"
          strokeWidth={1.4}
          fill="none"
        />
      </Svg>
      <View style={styles.signatureRule} />
      <Text style={styles.signatureName}>דגנית חגי</Text>
      <Text style={styles.signatureTitle}>מנהלת איכות, סדובסקי בע&quot;מ</Text>
      <Text style={styles.signatureTitle}>חוצות היוצר 13ב&#39;, אשקלון</Text>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <Image src={logoPath} style={styles.signatureLogo} />
    </View>
  );
}

export async function renderInspectionPdf(inspection: InspectionFull): Promise<Buffer> {
  const logoPath = join(process.cwd(), "public", "logo.png");
  const photos = inspection.photos.map((p) => ({
    ...p,
    absPath: storageAbsPath(p.url),
  }));
  const { landscape, portrait } = await groupPhotosByOrientation(photos);
  const measurementColumns = MEASUREMENT_COLUMNS[inspection.productType as ProductType];

  const doc = (
    <Document title={`דוח בקרת איכות ${inspection.serialNumber}`} author="Sadovsky Ltd">
      <Page size="A4" style={styles.page} wrap>
        <TopBand />
        <View style={styles.headerRowRtl}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={logoPath} style={styles.logo} />
          <View>
            <Text style={styles.title}>דוח בקרת איכות</Text>
            <Text style={styles.meta}>מספר סידורי: {inspection.serialNumber}</Text>
            <Text style={styles.meta}>תאריך: {formatDate(inspection.createdAt)}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>פרטים כלליים</Text>
        <View style={styles.kvGridRtl}>
          <KV label="תיאור המוצר" value={inspection.productDescription} />
          <KV label="קוד פריט סדובסקי" value={inspection.itemCodeSadovsky} />
          <KV label="מידות לפי מפרט" value={inspection.specDimensions} />
          <KV label="משקל לפי מפרט" value={inspection.specWeight} />
          <KV label="מספר הזמנה / מכולה" value={inspection.orderOrContainer} />
          <KV label="שם ספק" value={inspection.supplierName} />
          <KV label="שם הבודק/ת" value={inspection.inspector.name} />
          <KV
            label="תאריך בדיקה"
            value={inspection.inspectionDate ? formatDate(inspection.inspectionDate) : null}
          />
        </View>

        <Text style={styles.sectionTitle}>פרטי המדגם</Text>
        <View style={styles.kvGridRtl}>
          <KV label="כמות לבדיקה" value={inspection.qtyToInspect?.toString()} />
          <KV label="כמות קרטונים לבדיקה" value={inspection.cartonsToInspect?.toString()} />
          <KV label="כמות בהזמנה" value={inspection.qtyInOrder?.toString()} />
          <KV label="קוד פריט לקוח" value={inspection.customerItemCode} />
        </View>

        {CHECK_SECTIONS.map((section) => {
          const rows = inspection.checkItems.filter((c) => c.section === section);
          if (rows.length === 0) return null;
          return (
            <View key={section}>
              <Text style={styles.sectionTitle}>{CHECK_SECTION_LABELS_HE[section]}</Text>
              <View style={styles.table}>
                <View style={styles.trRtl}>
                  <Text style={[styles.th, styles.tdLabel]}></Text>
                  <Text style={styles.th}>{CHECK_RESULT_LABELS_HE.OK}</Text>
                  <Text style={styles.th}>{CHECK_RESULT_LABELS_HE.NOT_OK}</Text>
                  <Text style={styles.th}>{CHECK_RESULT_LABELS_HE.NOT_RELEVANT}</Text>
                  <Text style={[styles.th, { flex: 2 }]}>הערות</Text>
                </View>
                {rows.map((row) => (
                  <View style={styles.trRtl} key={row.id}>
                    <Text style={[styles.td, styles.tdLabel]}>{row.label}</Text>
                    <Text style={[styles.td, row.result === "OK" ? styles.tdOk : {}]}>
                      {row.result === "OK" ? "V" : ""}
                    </Text>
                    <Text style={[styles.td, row.result === "NOT_OK" ? styles.tdNotOk : {}]}>
                      {row.result === "NOT_OK" ? "X" : ""}
                    </Text>
                    <Text style={[styles.td, row.result === "NOT_RELEVANT" ? styles.tdNa : {}]}>
                      {row.result === "NOT_RELEVANT" ? "—" : ""}
                    </Text>
                    <View style={[styles.td, { flex: 2 }]}>
                      <BidiText text={row.note} />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          );
        })}

        {inspection.measurements.length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>מידות ומשקלים</Text>
            <View style={styles.table}>
              <View style={styles.trRtl}>
                {measurementColumns.map((col) => (
                  <Text style={styles.th} key={col.key}>
                    {col.labelHe}
                  </Text>
                ))}
              </View>
              {inspection.measurements.map((m) => (
                <View style={styles.trRtl} key={m.id}>
                  {measurementColumns.map((col) => (
                    <Text style={styles.td} key={col.key}>
                      {pdfSafe(String(m[col.key] ?? ""))}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          </View>
        )}

        {inspection.findings.length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>פירוט ממצאי הבדיקה</Text>
            <View style={styles.table}>
              <View style={styles.trRtl}>
                <Text style={[styles.th, { flex: 3 }]}>ממצא</Text>
                <Text style={styles.th}>דרגת חומרה</Text>
              </View>
              {inspection.findings.map((f) => (
                <View style={styles.trRtl} key={f.id}>
                  <View style={[styles.td, { flex: 3 }]}>
                    <BidiText text={f.text} />
                  </View>
                  <Text style={styles.td}>
                    {SEVERITY_LABELS_HE[f.severity as keyof typeof SEVERITY_LABELS_HE]}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <Text style={styles.sectionTitle}>מסקנות</Text>
        <View style={{ marginTop: 4 }}>
          <BidiText text={inspection.conclusions || "—"} style={{ lineHeight: 1.4 }} />
        </View>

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

export async function renderInspectionEnglishPdf(inspection: InspectionFull): Promise<Buffer> {
  const logoPath = join(process.cwd(), "public", "logo.png");
  const photos = inspection.photos.map((p) => ({
    ...p,
    absPath: storageAbsPath(p.url),
  }));
  const { landscape, portrait } = await groupPhotosByOrientation(photos);
  const measurementColumns = MEASUREMENT_COLUMNS[inspection.productType as ProductType];

  const doc = (
    <Document title={`Quality Control Report ${inspection.serialNumber}`} author="Sadovsky Ltd">
      <Page size="A4" style={styles.pageEn} wrap>
        <TopBand />
        <View style={styles.headerRow}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={logoPath} style={styles.logo} />
          <View>
            <Text style={styles.title}>Quality Control Report</Text>
            <Text style={styles.metaEn}>Serial number: {inspection.serialNumber}</Text>
            <Text style={styles.metaEn}>Date: {formatDate(inspection.createdAt)}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitleEn}>General Details</Text>
        <View style={styles.kvGrid}>
          <KV
            label="Product description"
            value={inspection.productDescriptionEn || inspection.productDescription}
            ltr
          />
          <KV label="SKU" value={inspection.itemCodeSadovsky} ltr />
          <KV label="Spec dimensions" value={inspection.specDimensions} ltr />
          <KV label="Spec weight" value={inspection.specWeight} ltr />
          <KV label="Order / container number" value={inspection.orderOrContainer} ltr />
          <KV label="Supplier" value={inspection.supplierNameEn || inspection.supplierName} ltr />
          <KV label="Inspector" value={inspection.inspectorNameEn || inspection.inspector.name} ltr />
          <KV
            label="Inspection date"
            value={inspection.inspectionDate ? formatDate(inspection.inspectionDate) : null}
            ltr
          />
        </View>

        <Text style={styles.sectionTitleEn}>Sample Details</Text>
        <View style={styles.kvGrid}>
          <KV label="Qty to inspect" value={inspection.qtyToInspect?.toString()} ltr />
          <KV label="Cartons to inspect" value={inspection.cartonsToInspect?.toString()} ltr />
          <KV label="Qty in order" value={inspection.qtyInOrder?.toString()} ltr />
          <KV label="Customer item code" value={inspection.customerItemCode} ltr />
        </View>

        {CHECK_SECTIONS.map((section) => {
          const rows = inspection.checkItems.filter((c) => c.section === section);
          if (rows.length === 0) return null;
          const titleEn = {
            PACKAGING: "Packaging",
            VISUAL: "Carton Visual Check",
            PRODUCT: "Product Results",
          }[section];
          return (
            <View key={section}>
              <Text style={styles.sectionTitleEn}>{titleEn}</Text>
              <View style={styles.table}>
                <View style={styles.tr}>
                  <Text style={[styles.thEn, styles.tdLabel]}></Text>
                  <Text style={styles.thEn}>{CHECK_RESULT_LABELS_EN.OK}</Text>
                  <Text style={styles.thEn}>{CHECK_RESULT_LABELS_EN.NOT_OK}</Text>
                  <Text style={styles.thEn}>{CHECK_RESULT_LABELS_EN.NOT_RELEVANT}</Text>
                  <Text style={[styles.thEn, { flex: 2 }]}>Notes</Text>
                </View>
                {rows.map((row) => (
                  <View style={styles.tr} key={row.id}>
                    <Text style={[styles.tdEn, styles.tdLabel]}>
                      {CHECK_ROW_LABELS_EN[row.label] ?? row.label}
                    </Text>
                    <Text style={[styles.tdEn, row.result === "OK" ? styles.tdOk : {}]}>
                      {row.result === "OK" ? "V" : ""}
                    </Text>
                    <Text style={[styles.tdEn, row.result === "NOT_OK" ? styles.tdNotOk : {}]}>
                      {row.result === "NOT_OK" ? "X" : ""}
                    </Text>
                    <Text style={[styles.tdEn, row.result === "NOT_RELEVANT" ? styles.tdNa : {}]}>
                      {row.result === "NOT_RELEVANT" ? "—" : ""}
                    </Text>
                    <Text style={[styles.tdEn, { flex: 2 }]}>{pdfSafe(row.noteEn || row.note)}</Text>
                  </View>
                ))}
              </View>
            </View>
          );
        })}

        {inspection.measurements.length > 0 && (
          <View>
            <Text style={styles.sectionTitleEn}>Measurements</Text>
            <View style={styles.table}>
              <View style={styles.tr}>
                {measurementColumns.map((col) => (
                  <Text style={styles.thEn} key={col.key}>
                    {col.labelEn}
                  </Text>
                ))}
              </View>
              {inspection.measurements.map((m) => (
                <View style={styles.tr} key={m.id}>
                  {measurementColumns.map((col) => (
                    <Text style={styles.tdEn} key={col.key}>
                      {col.kind === "color"
                        ? colorLabelEn(m[col.key] as string | null)
                        : pdfSafe(String(m[col.key] ?? ""))}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          </View>
        )}

        {inspection.findings.length > 0 && (
          <View>
            <Text style={styles.sectionTitleEn}>Findings</Text>
            <View style={styles.table}>
              <View style={styles.tr}>
                <Text style={[styles.thEn, { flex: 3 }]}>Finding</Text>
                <Text style={styles.thEn}>Severity</Text>
              </View>
              {inspection.findings.map((f) => (
                <View style={styles.tr} key={f.id}>
                  <Text style={[styles.tdEn, { flex: 3 }]}>{pdfSafe(f.textEn || f.text)}</Text>
                  <Text style={styles.tdEn}>
                    {SEVERITY_LABELS_EN[f.severity as keyof typeof SEVERITY_LABELS_EN]}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <Text style={styles.sectionTitleEn}>Conclusions</Text>
        <Text style={styles.conclusionsEn}>
          {inspection.conclusionsEn || inspection.conclusions || "—"}
        </Text>

        <PhotosSection
          landscape={landscape}
          portrait={portrait}
          sectionTitleStyle={styles.sectionTitleEn}
          sectionTitleText="Photos"
        />

        <SignatureBlock />

        <PageFooter lang="en" />
      </Page>
    </Document>
  );

  return renderToBuffer(doc);
}

function KV({ label, value, ltr }: { label: string; value?: string | null; ltr?: boolean }) {
  return (
    <View style={ltr ? styles.kvItem : styles.kvItemRtl}>
      <Text style={styles.kvLabel}>{label}:</Text>
      {ltr ? (
        <Text style={[styles.kvValue, { textAlign: "left" }]}>{value ? pdfSafe(value) : "—"}</Text>
      ) : (
        <View style={styles.kvValue}>
          <BidiText text={value || "—"} />
        </View>
      )}
    </View>
  );
}
