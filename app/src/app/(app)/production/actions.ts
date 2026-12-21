"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { israelDateString } from "@/lib/israelTime";
import { CHECK_STATES } from "@/lib/production";

// Opens the next numbered inspection of today (Israel date): the first click
// of the day becomes inspection 1, the next one 2, and so on. The day's
// record is created on that first click. Every active machine gets a row,
// pre-filled with the worker (and active/inactive state) it last had.
export async function openRound() {
  const user = await requireUser();
  const date = israelDateString();

  const day = await db.productionDay.upsert({
    where: { date },
    update: {},
    create: { date },
  });
  const machines = await db.productionMachine.findMany({
    where: { retired: false },
    orderBy: { order: "asc" },
  });

  // Two simultaneous clicks could pick the same number; the unique
  // (dayId, number) index rejects one of them, so just try again.
  for (let attempt = 0; attempt < 4; attempt++) {
    const last = await db.productionRound.aggregate({
      where: { dayId: day.id },
      _max: { number: true },
    });
    try {
      const round = await db.productionRound.create({
        data: {
          dayId: day.id,
          number: (last._max.number ?? 0) + 1,
          createdById: user.id,
          checks: {
            create: machines.map((m) => ({
              machineId: m.id,
              workerName: m.lastWorkerName,
              inactive: m.lastInactive,
            })),
          },
        },
      });
      revalidatePath("/production");
      redirect(`/production/${day.id}/${round.id}`);
    } catch (e) {
      if (typeof e === "object" && e && "code" in e && e.code === "P2002") continue;
      throw e;
    }
  }
  throw new Error("לא הצלחנו לפתוח בדיקה, נסו שוב");
}

const stateSchema = z.enum(CHECK_STATES).nullable();
const textSchema = z.string().trim().max(2000).nullable();

const patchSchema = z
  .object({
    workerName: z.string().trim().max(80).nullable(),
    inactive: z.boolean(),
    fabricType: z.string().trim().max(80).nullable(),
    edges: stateSchema,
    edgesNote: textSchema,
    welding: stateSchema,
    weldingNote: textSchema,
    holes: stateSchema,
    holesNote: textSchema,
    length: z.string().trim().max(40).nullable(),
    width: z.string().trim().max(40).nullable(),
    thickness: z.string().trim().max(40).nullable(),
  })
  .partial()
  .strict();

// Fields that count as "the machine was actually checked" — touching one of
// these for the first time stamps the check time (Israel time on display).
const CHECK_FIELDS = [
  "fabricType",
  "edges",
  "welding",
  "holes",
  "length",
  "width",
  "thickness",
] as const;

export async function updateCheck(checkId: string, patchInput: z.input<typeof patchSchema>) {
  await requireUser();
  const patch = patchSchema.parse(patchInput);
  // Empty strings are stored as null so "cleared" and "never filled" match.
  const data = Object.fromEntries(
    Object.entries(patch).map(([k, v]) => [k, v === "" ? null : v])
  ) as typeof patch;

  const existing = await db.productionCheck.findUniqueOrThrow({
    where: { id: checkId },
    select: { checkedAt: true, machineId: true },
  });
  const touchedCheck = CHECK_FIELDS.some((f) => f in data && data[f] !== null);
  const checkedAt = existing.checkedAt ?? (touchedCheck ? new Date() : null);

  const updated = await db.productionCheck.update({
    where: { id: checkId },
    data: { ...data, checkedAt },
    select: { checkedAt: true },
  });

  // Remember the latest worker / active state per machine for next time.
  if ("workerName" in data || "inactive" in data) {
    await db.productionMachine.update({
      where: { id: existing.machineId },
      data: {
        ...("workerName" in data ? { lastWorkerName: data.workerName ?? null } : {}),
        ...("inactive" in data ? { lastInactive: data.inactive } : {}),
      },
    });
  }
  return { checkedAt: updated.checkedAt?.toISOString() ?? null };
}

// New fabric types are saved for good and show up in every dropdown.
export async function addFabricType(nameInput: string) {
  await requireUser();
  const name = z.string().trim().min(1).max(60).parse(nameInput);
  const max = await db.fabricType.aggregate({ _max: { order: true } });
  const fabric = await db.fabricType.upsert({
    where: { name },
    update: {},
    create: { name, order: (max._max.order ?? 0) + 1 },
  });
  return fabric.name;
}

export async function updateRoundRemarks(roundId: string, remarks: string) {
  await requireUser();
  await db.productionRound.update({
    where: { id: roundId },
    data: { remarks: remarks.trim() === "" ? null : remarks.trim().slice(0, 4000) },
  });
}

// Only the day's last inspection can be removed, so numbering never has gaps.
export async function deleteLastRound(roundId: string) {
  await requireUser();
  const round = await db.productionRound.findUniqueOrThrow({
    where: { id: roundId },
    select: { dayId: true, number: true },
  });
  const later = await db.productionRound.count({
    where: { dayId: round.dayId, number: { gt: round.number } },
  });
  if (later > 0) throw new Error("ניתן למחוק רק את הבדיקה האחרונה ביום");

  await db.productionRound.delete({ where: { id: roundId } });
  // A day only exists because it has inspections, so drop it when emptied.
  const remaining = await db.productionRound.count({ where: { dayId: round.dayId } });
  if (remaining === 0) await db.productionDay.delete({ where: { id: round.dayId } });
  revalidatePath("/production");
  redirect(remaining === 0 ? "/production" : `/production/${round.dayId}`);
}
