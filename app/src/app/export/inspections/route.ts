import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  SEVERITY_LABELS_HE,
  SUPPLIER_CONTACT_LABELS_HE,
  type Severity,
  type SupplierContactStatus,
} from "@/lib/constants";

const SEVERITY_RANK: Record<string, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 };

function formatDate(d: Date | null): string {
  return d ? new Intl.DateTimeFormat("he-IL").format(d) : "";
}

// One row per closed inspection: order number, product name, item number
// (Sadovsky SKU), findings ("תקין" when there are none), then date, highest
// severity and the order's supplier follow-up state.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const inspections = await db.inspection.findMany({
    where: { status: "CLOSED" },
    include: {
      findings: { orderBy: { order: "asc" } },
      orderItem: { include: { purchaseOrder: true } },
    },
  });

  inspections.sort(
    (a, b) =>
      a.orderItem.purchaseOrder.orderNumber.localeCompare(b.orderItem.purchaseOrder.orderNumber) ||
      a.serialNumber - b.serialNumber
  );

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("בדיקות", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "מספר הזמנה", key: "order", width: 16 },
    { header: "שם המוצר", key: "product", width: 42 },
    { header: "מספר פריט", key: "sku", width: 16 },
    { header: "ממצאים", key: "findings", width: 60 },
    { header: "תאריך בדיקה", key: "date", width: 14 },
    { header: "חומרה גבוהה ביותר", key: "severity", width: 18 },
    { header: "פנייה לספק", key: "supplier", width: 20 },
  ];

  for (const i of inspections) {
    const findings = i.findings.filter((f) => f.text.trim() !== "");
    const top = findings.reduce<string | null>(
      (best, f) => (best === null || SEVERITY_RANK[f.severity] > SEVERITY_RANK[best] ? f.severity : best),
      null
    );
    const status = i.orderItem.purchaseOrder.supplierContactStatus as SupplierContactStatus | null;
    ws.addRow({
      order: i.orderItem.purchaseOrder.orderNumber,
      product: i.productDescription,
      sku: i.itemCodeSadovsky ?? i.orderItem.itemCode ?? "",
      findings:
        findings.length === 0
          ? "תקין"
          : findings
              .map((f) => `${f.text.trim()} (${SEVERITY_LABELS_HE[f.severity as Severity]})`)
              .join("\n"),
      date: formatDate(i.inspectionDate),
      severity: top ? SEVERITY_LABELS_HE[top as Severity] : "—",
      supplier: i.supplierContactNeeded && status ? SUPPLIER_CONTACT_LABELS_HE[status] : "",
    });
  }

  const header = ws.getRow(1);
  header.font = { bold: true };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEEF2FB" } };
  ws.eachRow((row) => {
    row.alignment = { vertical: "top", horizontal: "right", wrapText: true };
  });
  ws.autoFilter = { from: "A1", to: "G1" };

  const buffer = await wb.xlsx.writeBuffer();
  const name = `בדיקות-איכות-${new Date().toISOString().slice(0, 10)}.xlsx`;
  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "no-store",
    },
  });
}
