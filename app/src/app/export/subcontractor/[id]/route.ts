import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getSubcontractorInspectionForPdf,
  renderSubcontractorPdf,
} from "@/lib/pdf/renderSubcontractorPdf";
import { formatDayString } from "@/lib/israelTime";

// Generated on request from the current data; nothing is stored or cached.
export async function GET(_req: Request, ctx: RouteContext<"/export/subcontractor/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await ctx.params;
  const inspection = await getSubcontractorInspectionForPdf(id);
  if (!inspection) return new NextResponse("Not found", { status: 404 });

  const pdf = await renderSubcontractorPdf(inspection);
  const name = `בדיקת-קבלן-${inspection.subcontractor.name}-${formatDayString(inspection.date)}.pdf`;
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "no-store",
    },
  });
}
