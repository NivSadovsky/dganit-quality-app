import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getProductionDayForPdf, renderProductionDayPdf } from "@/lib/pdf/renderProductionDayPdf";
import { formatDayString } from "@/lib/israelTime";

// Generated on request from the current data, so an edit made a minute ago
// is always in the file — nothing is stored or cached.
export async function GET(_req: Request, ctx: RouteContext<"/export/production-day/[dayId]">) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const { dayId } = await ctx.params;
  const day = await getProductionDayForPdf(dayId);
  if (!day) return new NextResponse("Not found", { status: 404 });

  const pdf = await renderProductionDayPdf(day);
  const name = `בדיקות-ייצור-${formatDayString(day.date)}.pdf`;
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "no-store",
    },
  });
}
