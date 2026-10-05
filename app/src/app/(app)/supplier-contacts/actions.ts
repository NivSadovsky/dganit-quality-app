"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { SUPPLIER_CONTACT_STATUSES } from "@/lib/constants";

export async function setOrderSupplierStatus(
  orderId: string,
  status: (typeof SUPPLIER_CONTACT_STATUSES)[number]
) {
  await requireUser();
  const value = z.enum(SUPPLIER_CONTACT_STATUSES).parse(status);
  const order = await db.purchaseOrder.findUniqueOrThrow({
    where: { id: orderId },
    select: { supplierContactStatus: true },
  });
  // Only orders already on the supplier list can move through the lifecycle.
  if (order.supplierContactStatus === null) return;

  await db.purchaseOrder.update({
    where: { id: orderId },
    data: { supplierContactStatus: value, supplierContactUpdatedAt: new Date() },
  });
  revalidatePath("/supplier-contacts");
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
}
