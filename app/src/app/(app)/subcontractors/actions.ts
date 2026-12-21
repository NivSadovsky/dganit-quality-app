"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { DATE_STRING_RE } from "@/lib/israelTime";
import { MAX_SUBCONTRACTOR_PRODUCTS } from "@/lib/production";

const startSchema = z.object({
  date: z.string().regex(DATE_STRING_RE, "תאריך לא תקין"),
  name: z.string().trim().min(1, "יש לבחור קבלן").max(80),
});

// The date and subcontractor are fixed up front. A subcontractor name that is
// not in the list yet is added to it, so it shows up in the next inspection.
export async function startSubcontractorInspection(formData: FormData) {
  const user = await requireUser();
  const { date, name } = startSchema.parse({
    date: formData.get("date"),
    name: formData.get("name"),
  });

  const max = await db.subcontractor.aggregate({ _max: { order: true } });
  const subcontractor = await db.subcontractor.upsert({
    where: { name },
    update: {},
    create: { name, order: (max._max.order ?? 0) + 1 },
  });

  const inspection = await db.subcontractorInspection.create({
    data: {
      date,
      subcontractorId: subcontractor.id,
      createdById: user.id,
      products: { create: { position: 1 } },
    },
  });
  revalidatePath("/subcontractors");
  redirect(`/subcontractors/${inspection.id}`);
}

const patchSchema = z
  .object({
    name: z.string().trim().max(200),
    length: z.string().trim().max(40).nullable(),
    width: z.string().trim().max(40).nullable(),
    thickness: z.string().trim().max(40).nullable(),
    visual: z.enum(["OK", "ISSUE"]).nullable(),
    visualNote: z.string().trim().max(2000).nullable(),
  })
  .partial()
  .strict();

async function assertOpen(inspectionId: string) {
  const inspection = await db.subcontractorInspection.findUniqueOrThrow({
    where: { id: inspectionId },
    select: { status: true },
  });
  if (inspection.status !== "OPEN") throw new Error("הבדיקה הסתיימה");
}

export async function updateSubcontractorProduct(
  productId: string,
  patchInput: z.input<typeof patchSchema>
) {
  await requireUser();
  const patch = patchSchema.parse(patchInput);
  const data = Object.fromEntries(
    Object.entries(patch).map(([k, v]) => [k, v === "" && k !== "name" ? null : v])
  ) as typeof patch;

  const product = await db.subcontractorProduct.findUniqueOrThrow({
    where: { id: productId },
    select: { inspectionId: true },
  });
  await assertOpen(product.inspectionId);
  await db.subcontractorProduct.update({ where: { id: productId }, data });
}

// An inspection holds at most 20 products. The new one starts blank.
export async function addSubcontractorProduct(inspectionId: string) {
  await requireUser();
  await assertOpen(inspectionId);
  const [count, last] = await Promise.all([
    db.subcontractorProduct.count({ where: { inspectionId } }),
    db.subcontractorProduct.aggregate({ where: { inspectionId }, _max: { position: true } }),
  ]);
  if (count >= MAX_SUBCONTRACTOR_PRODUCTS) {
    throw new Error(`ניתן להוסיף עד ${MAX_SUBCONTRACTOR_PRODUCTS} מוצרים בבדיקה`);
  }
  await db.subcontractorProduct.create({
    data: { inspectionId, position: (last._max.position ?? 0) + 1 },
  });
  revalidatePath(`/subcontractors/${inspectionId}`);
}

export async function deleteSubcontractorProduct(productId: string) {
  await requireUser();
  const product = await db.subcontractorProduct.findUniqueOrThrow({
    where: { id: productId },
    select: { inspectionId: true },
  });
  await assertOpen(product.inspectionId);
  const count = await db.subcontractorProduct.count({ where: { inspectionId: product.inspectionId } });
  if (count <= 1) throw new Error("בבדיקה חייב להיות לפחות מוצר אחד");
  await db.subcontractorProduct.delete({ where: { id: productId } });
  revalidatePath(`/subcontractors/${product.inspectionId}`);
}

export async function setSubcontractorInspectionStatus(
  inspectionId: string,
  status: "OPEN" | "FINISHED"
) {
  await requireUser();
  await db.subcontractorInspection.update({
    where: { id: inspectionId },
    data: { status: z.enum(["OPEN", "FINISHED"]).parse(status) },
  });
  revalidatePath(`/subcontractors/${inspectionId}`);
  revalidatePath("/subcontractors");
}
