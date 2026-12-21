import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { OpenRoundButton } from "../OpenRoundButton";
import { formatDayString, formatIsraelTime, israelDateString, weekdayHe } from "@/lib/israelTime";

export default async function ProductionDayPage({ params }: PageProps<"/production/[dayId]">) {
  const { dayId } = await params;
  await requireUser();

  const day = await db.productionDay.findUnique({
    where: { id: dayId },
    include: {
      rounds: { orderBy: { number: "asc" }, include: { checks: true } },
    },
  });
  if (!day) notFound();

  const isToday = day.date === israelDateString();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <Link href="/production" className="text-sm text-brand underline">
        חזרה לבדיקות ייצור
      </Link>
      <div>
        <h1 className="text-xl font-bold text-brand">{formatDayString(day.date)}</h1>
        <p className="text-sm text-zinc-500">{weekdayHe(day.date)}</p>
      </div>

      {isToday && <OpenRoundButton nextNumber={day.rounds.length + 1} />}

      {day.rounds.length > 0 && (
        <a
          href={`/export/production-day/${day.id}`}
          className="block rounded-xl bg-white px-4 py-3 text-center text-sm font-semibold text-brand ring-1 ring-brand"
        >
          הורדת הדף כ-PDF
        </a>
      )}

      <div className="flex flex-col gap-2">
        {day.rounds.map((round) => {
          const active = round.checks.filter((c) => !c.inactive);
          const done = active.filter((c) => c.checkedAt).length;
          const problems = active.filter(
            (c) => c.edges === "NOT_OK" || c.welding === "NOT_OK" || c.holes === "NOT_OK"
          ).length;
          const first = round.checks
            .map((c) => c.checkedAt)
            .filter((t): t is Date => t !== null)
            .sort((a, b) => a.getTime() - b.getTime())[0];
          return (
            <Link
              key={round.id}
              href={`/production/${day.id}/${round.id}`}
              className={`flex items-center justify-between rounded-2xl p-4 shadow-sm ring-1 hover:ring-brand ${
                problems > 0 ? "bg-red-50 ring-red-300" : "bg-white ring-zinc-200"
              }`}
            >
              <div>
                <p className="font-medium">בדיקה {round.number}</p>
                <p className="text-xs text-zinc-500">
                  {first ? `החל מ-${formatIsraelTime(first)} · ` : ""}
                  {done}/{active.length} מכונות נבדקו
                </p>
              </div>
              {problems > 0 && (
                <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {problems} עם בעיה
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
