import { db } from "@/lib/db";

// Applies a change to an inspection's supplier-follow-up flag and keeps the
// order-level status in step:
//  - flag on:  order becomes NEEDED (red) unless it is already NEEDED or
//              CONTACTED; a RESOLVED order is reopened by a new flag.
//  - flag off: if no other inspection in the order is still flagged, the
//              order drops out of the supplier list.
// `manual` marks the choice as human so automation never overrides it.
export async function setInspectionSupplierContact(
  inspectionId: string,
  needed: boolean,
  manual: boolean
) {
  const inspection = await db.inspection.update({
    where: { id: inspectionId },
    data: { supplierContactNeeded: needed, ...(manual ? { supplierContactManual: true } : {}) },
    select: { orderItem: { select: { purchaseOrderId: true } } },
  });
  const orderId = inspection.orderItem.purchaseOrderId;
  const order = await db.purchaseOrder.findUniqueOrThrow({
    where: { id: orderId },
    select: { supplierContactStatus: true },
  });

  let next: string | null = order.supplierContactStatus;
  if (needed) {
    if (next === null || next === "RESOLVED") next = "NEEDED";
  } else {
    const stillFlagged = await db.inspection.count({
      where: { supplierContactNeeded: true, orderItem: { purchaseOrderId: orderId } },
    });
    if (stillFlagged === 0) next = null;
  }

  if (next !== order.supplierContactStatus) {
    await db.purchaseOrder.update({
      where: { id: orderId },
      data: { supplierContactStatus: next, supplierContactUpdatedAt: new Date() },
    });
  }
  return orderId;
}

// Called after a finding changes. Turns the flag on for a MEDIUM/HIGH
// finding, but only if nobody has set the switch by hand and it isn't on yet.
export async function autoFlagSupplierContact(inspectionId: string) {
  const inspection = await db.inspection.findUnique({
    where: { id: inspectionId },
    select: { supplierContactNeeded: true, supplierContactManual: true },
  });
  if (!inspection || inspection.supplierContactManual || inspection.supplierContactNeeded) return;
  await setInspectionSupplierContact(inspectionId, true, false);
}
