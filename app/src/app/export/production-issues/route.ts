import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDayString, formatIsraelTime, weekdayHe } from "@/lib/israelTime";
import { PRODUCTION_CHECKS } from "@/lib/production";

// One row per deviation found on the production floor (every check marked
// "not OK"), with everything needed to filter and count: when, which machine,
// who worked on it, what failed, and the measured dimensions.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const days = await db.productionDay.findMany({
    orderBy: { date: "asc" },
    include: {
      rounds: {
        orderBy: { number: "asc" },
        include: {
          createdBy: { select: { name: true } },
          checks: {
            where: { inactive: false, OR: PRODUCTION_CHECKS.map((c) => ({ [c.key]: "NOT_OK" })) },
            include: { machine: true },
            orderBy: { machine: { order: "asc" } },
          },
        },
      },
    },
  });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("חריגות", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "תאריך", key: "date", width: 12 },
    { header: "יום", key: "weekday", width: 10 },
    { header: "מס׳ בדיקה", key: "round", width: 11 },
    { header: "שעה", key: "time", width: 8 },
    { header: "מכונה", key: "machine", width: 10 },
    { header: "עובדת", key: "worker", width: 16 },
    { header: "סוג בד", key: "fabric", width: 16 },
    { header: "סוג חריגה", key: "issue", width: 16 },
    { header: "פירוט", key: "note", width: 44 },
    { header: "אורך (מ״מ)", key: "length", width: 12 },
    { header: "רוחב (מ״מ)", key: "width", width: 12 },
    { header: "עובי (מ״מ)", key: "thickness", width: 12 },
    { header: "בודקת", key: "inspector", width: 14 },
    { header: "הערות לבדיקה", key: "remarks", width: 36 },
  ];

  // Measurements are typed as free text; keep numbers numeric so Excel can
  // average and filter them.
  const num = (v: string | null) => (v && /^\d+(\.\d+)?$/.test(v) ? Number(v) : (v ?? ""));

  for (const day of days) {
    for (const round of day.rounds) {
      for (const check of round.checks) {
        for (const p of PRODUCTION_CHECKS) {
          if (check[p.key] !== "NOT_OK") continue;
          ws.addRow({
            date: formatDayString(day.date),
            weekday: weekdayHe(day.date),
            round: round.number,
            time: formatIsraelTime(check.checkedAt),
            machine: check.machine.name,
            worker: check.workerName ?? "",
            fabric: check.fabricType ?? "",
            issue: p.label,
            note: check[p.noteKey] ?? "",
            length: num(check.length),
            width: num(check.width),
            thickness: num(check.thickness),
            inspector: round.createdBy.name,
            remarks: round.remarks ?? "",
          });
        }
      }
    }
  }

  const header = ws.getRow(1);
  header.font = { bold: true };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEEF2FB" } };
  ws.eachRow((row) => {
    row.alignment = { vertical: "top", horizontal: "right", wrapText: true };
  });
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };

  const buffer = await wb.xlsx.writeBuffer();
  const name = `חריגות-ייצור-${new Date().toISOString().slice(0, 10)}.xlsx`;
  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "no-store",
    },
  });
}
