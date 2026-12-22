import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { OpenRoundButton } from "./OpenRoundButton";
import { formatDayString, israelDateString, weekdayHe } from "@/lib/israelTime";
import { ChevronIcon, DownloadIcon } from "@/components/ui";

export default async function ProductionPage() {
  await requireUser();

  const days = await db.productionDay.findMany({
    orderBy: { date: "desc" },
    include: { rounds: { select: { id: true } } },
  });
  const today = israelDateString();
  const todayRecord = days.find((d) => d.date === today);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="text-2xl font-bold text-brand">בדיקות ייצור</h1>
        <a
          href="/export/production-issues"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-semibold text-brand ring-1 ring-brand/40 transition-colors hover:bg-brand-tint"
        >
          <DownloadIcon className="size-4" />
          אקסל חריגות
        </a>
      </div>

      <div className="card">
        <p className="mb-3 text-sm text-slate-500">
          היום, {weekdayHe(today)} <span className="tabular">{formatDayString(today)}</span>
          {todayRecord ? ` · ${todayRecord.rounds.length} בדיקות עד כה` : ""}
        </p>
        <OpenRoundButton nextNumber={(todayRecord?.rounds.length ?? 0) + 1} />
        {todayRecord && (
          <Link
            href={`/production/${todayRecord.id}`}
            className="mt-2 flex min-h-11 items-center justify-center text-sm font-medium text-brand hover:underline"
          >
            מעבר לדף היום
          </Link>
        )}
      </div>

      {days.length === 0 && (
        <p className="card p-6 text-center text-sm text-slate-500">עדיין לא בוצעו בדיקות ייצור.</p>
      )}

      <div className="flex flex-col gap-2">
        {days.map((day) => (
          <Link
            key={day.id}
            href={`/production/${day.id}`}
            className="card flex items-center gap-3 transition-shadow hover:shadow-md"
          >
            <div className="min-w-0 flex-1">
              <p className="tabular text-base font-semibold">{formatDayString(day.date)}</p>
              <p className="text-sm text-slate-500">
                {weekdayHe(day.date)} · {day.rounds.length} בדיקות
              </p>
            </div>
            <ChevronIcon className="size-5 shrink-0 text-slate-400" />
          </Link>
        ))}
      </div>
    </div>
  );
}
