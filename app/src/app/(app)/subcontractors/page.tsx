import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDayString, weekdayHe } from "@/lib/israelTime";
import { ChevronIcon, PlusIcon, Pill } from "@/components/ui";

export default async function SubcontractorsPage() {
  await requireUser();
  const inspections = await db.subcontractorInspection.findMany({
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    include: {
      subcontractor: true,
      products: { select: { visual: true, dimensionsStatus: true } },
    },
  });

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-brand">בדיקות קבלני משנה</h1>
        <Link
          href="/subcontractors/new"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          <PlusIcon className="size-4" />
          בדיקה חדשה
        </Link>
      </div>

      {inspections.length === 0 && (
        <p className="card p-6 text-center text-sm text-slate-500">עדיין לא בוצעו בדיקות קבלני משנה.</p>
      )}

      <div className="flex flex-col gap-2">
        {inspections.map((i) => {
          const issues = i.products.filter(
            (p) => p.visual === "ISSUE" || p.dimensionsStatus === "NOT_OK"
          ).length;
          return (
            <Link
              key={i.id}
              href={`/subcontractors/${i.id}`}
              className={`flex items-center gap-3 rounded-2xl p-4 shadow-sm ring-1 transition-shadow hover:shadow-md ${
                issues > 0 ? "bg-red-50 ring-red-200" : "bg-white ring-slate-200"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold">{i.subcontractor.name}</p>
                <p className="text-sm text-slate-500">
                  {weekdayHe(i.date)}, <span className="tabular">{formatDayString(i.date)}</span> ·{" "}
                  {i.products.length} מוצרים
                </p>
              </div>
              {i.status === "OPEN" && <Pill tone="neutral">בעבודה</Pill>}
              {issues > 0 && <Pill tone="bad">{issues} עם בעיה</Pill>}
              <ChevronIcon className="size-5 shrink-0 text-slate-400" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
