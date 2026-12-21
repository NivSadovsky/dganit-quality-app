import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDayString, weekdayHe } from "@/lib/israelTime";
import type { CheckState } from "@/lib/production";
import { RoundChecks, type CheckRow } from "./RoundChecks";
import { RoundRemarks } from "./RoundRemarks";
import { DeleteRoundButton } from "./DeleteRoundButton";

export default async function RoundPage({
  params,
}: PageProps<"/production/[dayId]/[roundId]">) {
  const { dayId, roundId } = await params;
  await requireUser();

  const round = await db.productionRound.findUnique({
    where: { id: roundId },
    include: {
      day: true,
      createdBy: { select: { name: true } },
      checks: { include: { machine: true }, orderBy: { machine: { order: "asc" } } },
    },
  });
  if (!round || round.dayId !== dayId) notFound();

  const [fabricTypes, lastNumber] = await Promise.all([
    db.fabricType.findMany({ orderBy: { order: "asc" } }),
    db.productionRound.aggregate({ where: { dayId }, _max: { number: true } }),
  ]);

  const checks: CheckRow[] = round.checks.map((c) => ({
    id: c.id,
    machineName: c.machine.name,
    workerName: c.workerName,
    inactive: c.inactive,
    fabricType: c.fabricType,
    checkedAt: c.checkedAt?.toISOString() ?? null,
    edges: c.edges as CheckState | null,
    edgesNote: c.edgesNote,
    welding: c.welding as CheckState | null,
    weldingNote: c.weldingNote,
    holes: c.holes as CheckState | null,
    holesNote: c.holesNote,
    length: c.length,
    width: c.width,
    thickness: c.thickness,
  }));

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-4">
      <Link href={`/production/${dayId}`} className="text-sm text-brand underline">
        חזרה ליום {formatDayString(round.day.date)}
      </Link>
      <div>
        <h1 className="text-xl font-bold text-brand">בדיקה {round.number}</h1>
        <p className="text-sm text-zinc-500">
          {weekdayHe(round.day.date)}, {formatDayString(round.day.date)} · נפתחה על ידי{" "}
          {round.createdBy.name}
        </p>
      </div>

      <RoundChecks checks={checks} fabricTypes={fabricTypes.map((f) => f.name)} />
      <RoundRemarks roundId={round.id} initial={round.remarks ?? ""} />
      {round.number === lastNumber._max.number && (
        <DeleteRoundButton roundId={round.id} number={round.number} />
      )}
    </div>
  );
}
