import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { OpenRoundButton } from "../OpenRoundButton";
import { formatDayString, formatIsraelTime, israelDateString, weekdayHe } from "@/lib/israelTime";
import { BackLink, ChevronIcon, DownloadIcon, Pill } from "@/components/ui";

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
      <BackLink href="/production">חזרה לבדיקות ייצור</BackLink>
      <div>
        <h1 className="tabular text-2xl font-bold text-brand">{formatDayString(day.date)}</h1>
        <p className="text-sm text-slate-500">{weekdayHe(day.date)}</p>
      </div>

      {isToday && <OpenRoundButton nextNumber={day.rounds.length + 1} />}

      {day.rounds.length > 0 && (
        <a
          href={`/export/production-day/${day.id}`}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-brand ring-1 ring-brand/40 transition-colors hover:bg-brand-tint"
        >
          <DownloadIcon className="size-4" />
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
              className={`flex items-center gap-3 rounded-2xl p-4 shadow-sm ring-1 transition-shadow hover:shadow-md ${
                problems > 0 ? "bg-red-50 ring-red-200" : "bg-white ring-slate-200"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold">בדיקה {round.number}</p>
                <p className="tabular text-sm text-slate-500">
                  {first ? `החל מ-${formatIsraelTime(first)} · ` : ""}
                  {done}/{active.length} מכונות נבדקו
                </p>
              </div>
              {problems > 0 && <Pill tone="bad">{problems} עם בעיה</Pill>}
              <ChevronIcon className="size-5 shrink-0 text-slate-400" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
