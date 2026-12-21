import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { OpenRoundButton } from "./OpenRoundButton";
import { formatDayString, israelDateString, weekdayHe } from "@/lib/israelTime";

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
      <h1 className="text-xl font-bold text-brand">בדיקות ייצור</h1>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
        <p className="mb-3 text-sm text-zinc-500">
          היום, {weekdayHe(today)} {formatDayString(today)}
          {todayRecord ? ` · ${todayRecord.rounds.length} בדיקות עד כה` : ""}
        </p>
        <OpenRoundButton nextNumber={(todayRecord?.rounds.length ?? 0) + 1} />
        {todayRecord && (
          <Link
            href={`/production/${todayRecord.id}`}
            className="mt-3 block text-center text-sm text-brand underline"
          >
            מעבר לדף היום
          </Link>
        )}
      </div>

      {days.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-zinc-500 ring-1 ring-zinc-200">
          עדיין לא בוצעו בדיקות ייצור.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {days.map((day) => (
          <Link
            key={day.id}
            href={`/production/${day.id}`}
            className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 hover:ring-brand"
          >
            <div>
              <p className="font-medium">{formatDayString(day.date)}</p>
              <p className="text-xs text-zinc-500">{weekdayHe(day.date)}</p>
            </div>
            <span className="text-xs text-zinc-400">{day.rounds.length} בדיקות</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
