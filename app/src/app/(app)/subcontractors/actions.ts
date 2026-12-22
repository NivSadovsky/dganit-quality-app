"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { DATE_STRING_RE } from "@/lib/israelTime";
import {
  MAX_PRODUCT_PHOTOS,
  MAX_SUBCONTRACTOR_PHOTOS,
  MAX_SUBCONTRACTOR_PRODUCTS,
} from "@/lib/production";
import { deleteFile, saveFile } from "@/lib/storage";
import { compressPhoto } from "@/lib/image";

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
      inspectorName: user.name,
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
    dimensionsStatus: z.enum(["OK", "NOT_OK"]).nullable(),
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
    select: { inspectionId: true, photos: { select: { url: true } } },
  });
  await assertOpen(product.inspectionId);
  const count = await db.subcontractorProduct.count({ where: { inspectionId: product.inspectionId } });
  if (count <= 1) throw new Error("בבדיקה חייב להיות לפחות מוצר אחד");
  await db.subcontractorProduct.delete({ where: { id: productId } });
  await Promise.all(product.photos.map((photo) => deleteFile(photo.url)));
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

const detailsSchema = z
  .object({
    inspectorName: z.string().trim().max(80).nullable(),
    generalText: z.string().trim().max(4000).nullable(),
    remarks: z.string().trim().max(4000).nullable(),
  })
  .partial()
  .strict();

// General details and the closing remarks, filled in by hand.
export async function updateSubcontractorDetails(
  inspectionId: string,
  patchInput: z.input<typeof detailsSchema>
) {
  await requireUser();
  await assertOpen(inspectionId);
  const patch = detailsSchema.parse(patchInput);
  const data = Object.fromEntries(
    Object.entries(patch).map(([k, v]) => [k, v === "" ? null : v])
  ) as typeof patch;
  await db.subcontractorInspection.update({ where: { id: inspectionId }, data });
}

// ---- photos ---------------------------------------------------------------

export async function uploadSubcontractorPhoto(
  inspectionId: string,
  formData: FormData,
  productId: string | null = null
) {
  await requireUser();
  await assertOpen(inspectionId);
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) throw new Error("לא נבחר קובץ");
  if (!file.type.startsWith("image/")) throw new Error("ניתן להעלות תמונות בלבד");

  if (productId) {
    await db.subcontractorProduct.findFirstOrThrow({
      where: { id: productId, inspectionId },
      select: { id: true },
    });
  }
  const limit = productId ? MAX_PRODUCT_PHOTOS : MAX_SUBCONTRACTOR_PHOTOS;
  const count = await db.subcontractorPhoto.count({ where: { inspectionId, productId } });
  if (count >= limit) throw new Error(`ניתן להעלות עד ${limit} תמונות`);

  const rawExt = file.name.split(".").pop()?.toLowerCase() ?? "";
  const photo = await compressPhoto(Buffer.from(await file.arrayBuffer()));
  const ext = photo.ext || (/^[a-z0-9]{1,5}$/.test(rawExt) ? rawExt : "jpg");
  const url = await saveFile(`subcontractor-photos/${inspectionId}/${Date.now()}.${ext}`, photo.data);

  const last = await db.subcontractorPhoto.aggregate({ where: { inspectionId }, _max: { order: true } });
  await db.subcontractorPhoto.create({
    data: { inspectionId, productId, url, order: (last._max.order ?? -1) + 1 },
  });
  revalidatePath(`/subcontractors/${inspectionId}`);
}

export async function updateSubcontractorPhotoNote(photoId: string, note: string) {
  await requireUser();
  const photo = await db.subcontractorPhoto.findUniqueOrThrow({
    where: { id: photoId },
    select: { inspectionId: true },
  });
  await assertOpen(photo.inspectionId);
  await db.subcontractorPhoto.update({
    where: { id: photoId },
    data: { note: note.trim() === "" ? null : note.trim().slice(0, 300) },
  });
}

export async function deleteSubcontractorPhoto(photoId: string) {
  await requireUser();
  const photo = await db.subcontractorPhoto.findUniqueOrThrow({
    where: { id: photoId },
    select: { inspectionId: true, url: true },
  });
  await assertOpen(photo.inspectionId);
  await db.subcontractorPhoto.delete({ where: { id: photoId } });
  await deleteFile(photo.url);
  revalidatePath(`/subcontractors/${photo.inspectionId}`);
}
