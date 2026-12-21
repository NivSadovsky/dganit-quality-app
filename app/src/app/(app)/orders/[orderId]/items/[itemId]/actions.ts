"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { saveFile } from "@/lib/storage";
import { compressPhoto } from "@/lib/image";
import { CHECK_RESULTS, SEVERITIES, PRODUCT_TYPES } from "@/lib/constants";
import { renderInspectionPdf, renderInspectionEnglishPdf } from "@/lib/pdf/renderInspectionPdf";
import { inspectionInclude, startInspection } from "@/lib/inspections";
import { autoFlagSupplierContact, setInspectionSupplierContact } from "@/lib/supplierContact";

async function revalidateInspection(inspectionId: string) {
  const inspection = await db.inspection.findUnique({
    where: { id: inspectionId },
    select: { orderItem: { select: { purchaseOrderId: true, id: true } } },
  });
  if (inspection) {
    revalidatePath(
      `/orders/${inspection.orderItem.purchaseOrderId}/items/${inspection.orderItem.id}`
    );
  }
}

// ---- start inspection (product-type selection) ---------------------------

export async function startInspectionAction(formData: FormData) {
  const user = await requireUser();
  const itemId = formData.get("itemId") as string;
  const productType = z.enum(PRODUCT_TYPES).parse(formData.get("productType"));

  const item = await db.orderItem.findUniqueOrThrow({ where: { id: itemId } });
  await startInspection(itemId, user.id, productType);
  revalidatePath(`/orders/${item.purchaseOrderId}/items/${itemId}`);
  redirect(`/orders/${item.purchaseOrderId}/items/${itemId}`);
}

// ---- general / sample details -------------------------------------------

const generalSchema = z.object({
  productDescription: z.string().trim().min(1),
  itemCodeSadovsky: z.string().trim().optional(),
  specDimensions: z.string().trim().optional(),
  specWeight: z.string().trim().optional(),
  orderOrContainer: z.string().trim().optional(),
  supplierName: z.string().trim().optional(),
  inspectionDate: z.coerce.date().optional(),
});

export async function updateGeneralDetails(inspectionId: string, formData: FormData) {
  await requireUser();
  const raw = Object.fromEntries(formData);
  const parsed = generalSchema.parse({ ...raw, inspectionDate: raw.inspectionDate || undefined });
  await db.inspection.update({ where: { id: inspectionId }, data: parsed });
  await revalidateInspection(inspectionId);
}

const sampleSchema = z.object({
  qtyToInspect: z.coerce.number().int().min(0).optional(),
  cartonsToInspect: z.coerce.number().int().min(0).optional(),
  qtyInOrder: z.coerce.number().int().min(0).optional(),
  customerItemCode: z.string().trim().optional(),
});

export async function updateSampleDetails(inspectionId: string, formData: FormData) {
  await requireUser();
  const raw = Object.fromEntries(formData);
  const parsed = sampleSchema.parse({
    qtyToInspect: raw.qtyToInspect || undefined,
    cartonsToInspect: raw.cartonsToInspect || undefined,
    qtyInOrder: raw.qtyInOrder || undefined,
    customerItemCode: raw.customerItemCode,
  });
  await db.inspection.update({ where: { id: inspectionId }, data: parsed });
  await revalidateInspection(inspectionId);
}

export async function updateConclusions(inspectionId: string, conclusions: string) {
  await requireUser();
  await db.inspection.update({ where: { id: inspectionId }, data: { conclusions } });
  await revalidateInspection(inspectionId);
}

// ---- check items (תקין / לא תקין) ----------------------------------------

const resultSchema = z.enum(CHECK_RESULTS);

export async function updateCheckItem(
  checkItemId: string,
  data: { result?: (typeof CHECK_RESULTS)[number]; note?: string; noteEn?: string }
) {
  await requireUser();
  const item = await db.inspectionCheckItem.update({
    where: { id: checkItemId },
    data: {
      ...(data.result ? { result: resultSchema.parse(data.result) } : {}),
      ...(data.note !== undefined ? { note: data.note } : {}),
      ...(data.noteEn !== undefined ? { noteEn: data.noteEn } : {}),
    },
  });
  await revalidateInspection(item.inspectionId);
}

// ---- measurements ----------------------------------------------------------

export async function addMeasurementRow(inspectionId: string) {
  await requireUser();
  const count = await db.inspectionMeasurement.count({ where: { inspectionId } });
  await db.inspectionMeasurement.create({ data: { inspectionId, order: count } });
  await revalidateInspection(inspectionId);
}

export async function updateMeasurementRow(
  rowId: string,
  data: {
    unitWeightG?: number | null;
    widthCm?: number | null;
    lengthCm?: number | null;
    color?: string | null;
    clothWeightG?: number | null;
    padWeightG?: number | null;
    thicknessCm?: number | null;
    rollWeightG?: number | null;
    threadThicknessMicron?: number | null;
    fabricType?: string | null;
  }
) {
  await requireUser();
  const row = await db.inspectionMeasurement.update({ where: { id: rowId }, data });
  await revalidateInspection(row.inspectionId);
}

export async function deleteMeasurementRow(rowId: string) {
  await requireUser();
  const row = await db.inspectionMeasurement.delete({ where: { id: rowId } });
  await revalidateInspection(row.inspectionId);
}

// ---- findings ----------------------------------------------------------

export async function addFinding(inspectionId: string) {
  await requireUser();
  const count = await db.inspectionFinding.count({ where: { inspectionId } });
  await db.inspectionFinding.create({
    data: { inspectionId, order: count, text: "" },
  });
  await revalidateInspection(inspectionId);
}

export async function updateFinding(
  findingId: string,
  data: { text?: string; textEn?: string; severity?: (typeof SEVERITIES)[number] }
) {
  await requireUser();
  const finding = await db.inspectionFinding.update({
    where: { id: findingId },
    data: {
      ...(data.text !== undefined ? { text: data.text } : {}),
      ...(data.textEn !== undefined ? { textEn: data.textEn } : {}),
      ...(data.severity ? { severity: z.enum(SEVERITIES).parse(data.severity) } : {}),
    },
  });
  if (finding.severity === "MEDIUM" || finding.severity === "HIGH") {
    await autoFlagSupplierContact(finding.inspectionId);
  }
  await revalidateInspection(finding.inspectionId);
}

// Manual switch below the findings. Sets supplierContactManual so automation
// (a later MEDIUM/HIGH finding) never overrides what the manager chose.
export async function setSupplierContactNeeded(inspectionId: string, needed: boolean) {
  await requireUser();
  const orderId = await setInspectionSupplierContact(inspectionId, needed, true);
  await revalidateInspection(inspectionId);
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/supplier-contacts");
}

export async function deleteFinding(findingId: string) {
  await requireUser();
  const finding = await db.inspectionFinding.delete({ where: { id: findingId } });
  await revalidateInspection(finding.inspectionId);
}

// ---- photos ----------------------------------------------------------

const MAX_PHOTOS = 10;

export async function uploadPhoto(inspectionId: string, formData: FormData) {
  await requireUser();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return;

  const count = await db.inspectionPhoto.count({ where: { inspectionId } });
  if (count >= MAX_PHOTOS) return;

  const photo = await compressPhoto(Buffer.from(await file.arrayBuffer()));
  const rawExt = file.name.split(".").pop()?.toLowerCase() ?? "";
  const ext = photo.ext || (/^[a-z0-9]{1,5}$/.test(rawExt) ? rawExt : "jpg");
  const relPath = await saveFile(`inspection-photos/${inspectionId}/${Date.now()}.${ext}`, photo.data);

  await db.inspectionPhoto.create({
    data: { inspectionId, order: count, url: relPath, isPrimary: count === 0 },
  });
  await revalidateInspection(inspectionId);
}

export async function updatePhotoNote(photoId: string, note: string) {
  await requireUser();
  const photo = await db.inspectionPhoto.update({ where: { id: photoId }, data: { note } });
  await revalidateInspection(photo.inspectionId);
}

export async function deletePhoto(photoId: string) {
  await requireUser();
  const photo = await db.inspectionPhoto.delete({ where: { id: photoId } });
  await revalidateInspection(photo.inspectionId);
}

// ---- translation (English report, generated on demand) -----------------

export async function updateInspectionTranslation(
  inspectionId: string,
  data: {
    inspectorNameEn?: string;
    conclusionsEn?: string;
    productDescriptionEn?: string;
    supplierNameEn?: string;
  }
) {
  await requireUser();
  await db.inspection.update({
    where: { id: inspectionId },
    data: {
      ...(data.inspectorNameEn !== undefined ? { inspectorNameEn: data.inspectorNameEn } : {}),
      ...(data.conclusionsEn !== undefined ? { conclusionsEn: data.conclusionsEn } : {}),
      ...(data.productDescriptionEn !== undefined
        ? { productDescriptionEn: data.productDescriptionEn }
        : {}),
      ...(data.supplierNameEn !== undefined ? { supplierNameEn: data.supplierNameEn } : {}),
    },
  });
  await revalidateInspection(inspectionId);
}

export async function generateEnglishPdf(inspectionId: string) {
  await requireUser();
  const inspection = await db.inspection.findUniqueOrThrow({
    where: { id: inspectionId },
    include: inspectionInclude,
  });

  const pdfBuffer = await renderInspectionEnglishPdf(inspection);
  const relPath = await saveFile(
    `inspection-reports/${inspection.serialNumber}-en.pdf`,
    pdfBuffer
  );

  await db.inspection.update({
    where: { id: inspectionId },
    data: { pdfUrlEn: relPath, pdfGeneratedAt: new Date() },
  });
  revalidatePath(
    `/orders/${inspection.orderItem.purchaseOrderId}/items/${inspection.orderItemId}/translate`
  );
  revalidatePath(`/orders/${inspection.orderItem.purchaseOrderId}/items/${inspection.orderItemId}`);
}

// Re-renders the PDF(s) for an already-closed inspection with the current
// template/code — for when a report-layout fix (e.g. alignment, photo
// cropping) needs to reach inspections closed before the fix shipped,
// without redoing the inspection itself. Regenerates the English PDF too
// if one already exists, since it can carry the same stale layout.
export async function regenerateInspectionPdf(inspectionId: string) {
  await requireUser();
  const inspection = await db.inspection.findUniqueOrThrow({
    where: { id: inspectionId },
    include: inspectionInclude,
  });

  const pdfBuffer = await renderInspectionPdf(inspection);
  const relPath = await saveFile(`inspection-reports/${inspection.serialNumber}.pdf`, pdfBuffer);
  const data: { pdfUrl: string; pdfUrlEn?: string; pdfGeneratedAt: Date } = {
    pdfUrl: relPath,
    pdfGeneratedAt: new Date(),
  };

  if (inspection.pdfUrlEn) {
    const enBuffer = await renderInspectionEnglishPdf(inspection);
    data.pdfUrlEn = await saveFile(`inspection-reports/${inspection.serialNumber}-en.pdf`, enBuffer);
  }

  await db.inspection.update({ where: { id: inspectionId }, data });
  revalidatePath(`/orders/${inspection.orderItem.purchaseOrderId}/items/${inspection.orderItemId}`);
}

// ---- close ----------------------------------------------------------

export async function closeInspection(inspectionId: string) {
  await requireUser();
  const inspection = await db.inspection.findUniqueOrThrow({
    where: { id: inspectionId },
    include: inspectionInclude,
  });

  const pdfBuffer = await renderInspectionPdf(inspection);
  const relPath = await saveFile(
    `inspection-reports/${inspection.serialNumber}.pdf`,
    pdfBuffer
  );

  await db.inspection.update({
    where: { id: inspectionId },
    data: { status: "CLOSED", closedAt: new Date(), pdfUrl: relPath, pdfGeneratedAt: new Date() },
  });

  revalidatePath(`/orders/${inspection.orderItem.purchaseOrderId}/items/${inspection.orderItemId}`);
}
