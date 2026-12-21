import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDayString, weekdayHe } from "@/lib/israelTime";

export default async function SubcontractorsPage() {
  await requireUser();
  const inspections = await db.subcontractorInspection.findMany({
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    include: {
      subcontractor: true,
      products: { select: { visual: true } },
    },
  });

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-brand">בדיקות קבלני משנה</h1>
        <Link
          href="/subcontractors/new"
          className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white"
        >
          + בדיקה חדשה
        </Link>
      </div>

      {inspections.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-zinc-500 ring-1 ring-zinc-200">
          עדיין לא בוצעו בדיקות קבלני משנה.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {inspections.map((i) => {
          const issues = i.products.filter((p) => p.visual === "ISSUE").length;
          return (
            <Link
              key={i.id}
              href={`/subcontractors/${i.id}`}
              className={`flex items-center justify-between rounded-2xl p-4 shadow-sm ring-1 hover:ring-brand ${
                issues > 0 ? "bg-red-50 ring-red-300" : "bg-white ring-zinc-200"
              }`}
            >
              <div>
                <p className="font-medium">{i.subcontractor.name}</p>
                <p className="text-xs text-zinc-500">
                  {weekdayHe(i.date)}, {formatDayString(i.date)} · {i.products.length} מוצרים
                  {i.status === "OPEN" ? " · בעבודה" : ""}
                </p>
              </div>
              {issues > 0 && (
                <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {issues} עם בעיה
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
