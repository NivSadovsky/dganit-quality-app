import Link from "next/link";
import { db } from "@/lib/db";
import {
  SEVERITY_LABELS_HE,
  SUPPLIER_CONTACT_LABELS_HE,
  type Severity,
  type SupplierContactStatus,
} from "@/lib/constants";
import { StatusButtons } from "./StatusButtons";

const ORDER: Record<string, number> = { NEEDED: 0, CONTACTED: 1, RESOLVED: 2 };

const CARD: Record<SupplierContactStatus, string> = {
  NEEDED: "bg-red-50 ring-red-300",
  CONTACTED: "bg-yellow-50 ring-yellow-300",
  RESOLVED: "bg-green-50 ring-green-300",
};

const BADGE: Record<SupplierContactStatus, string> = {
  NEEDED: "bg-red-600 text-white",
  CONTACTED: "bg-yellow-400 text-zinc-900",
  RESOLVED: "bg-green-600 text-white",
};

export default async function SupplierContactsPage() {
  const orders = await db.purchaseOrder.findMany({
    where: { supplierContactStatus: { not: null } },
    include: {
      items: {
        include: {
          inspections: {
            where: { supplierContactNeeded: true },
            include: { findings: { orderBy: { order: "asc" } } },
          },
        },
      },
    },
  });

  orders.sort(
    (a, b) =>
      ORDER[a.supplierContactStatus ?? "RESOLVED"] - ORDER[b.supplierContactStatus ?? "RESOLVED"] ||
      (b.supplierContactUpdatedAt?.getTime() ?? 0) - (a.supplierContactUpdatedAt?.getTime() ?? 0)
  );

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <Link href="/orders" className="text-sm text-brand underline">
        חזרה לרשימת ההזמנות
      </Link>
      <h1 className="text-xl font-bold text-brand">פניות לספקים</h1>

      {orders.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-zinc-500 ring-1 ring-zinc-200">
          אין כרגע הזמנות שסומנו לפנייה לספק.
        </p>
      )}

      {orders.map((order) => {
        const status = order.supplierContactStatus as SupplierContactStatus;
        const flagged = order.items.flatMap((item) =>
          item.inspections.map((inspection) => ({ item, inspection }))
        );
        return (
          <div key={order.id} className={`rounded-2xl p-4 shadow-sm ring-1 ${CARD[status]}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link href={`/orders/${order.id}`} className="font-bold text-brand underline">
                  הזמנה {order.orderNumber}
                </Link>
                {order.containerNumber && (
                  <p className="text-xs text-zinc-500">מכולה: {order.containerNumber}</p>
                )}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${BADGE[status]}`}>
                {SUPPLIER_CONTACT_LABELS_HE[status]}
              </span>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {flagged.map(({ item, inspection }) => {
                const findings = inspection.findings.filter((f) => f.text.trim() !== "");
                return (
                  <div key={inspection.id} className="rounded-xl bg-white/70 p-3 text-sm">
                    <Link
                      href={`/orders/${order.id}/items/${item.id}`}
                      className="font-medium underline"
                    >
                      {inspection.productDescription}
                    </Link>
                    <p className="text-xs text-zinc-500">
                      {inspection.itemCodeSadovsky ?? item.itemCode ?? "ללא קוד פריט"}
                      {inspection.supplierName ? ` · ספק: ${inspection.supplierName}` : ""}
                    </p>
                    {findings.length === 0 ? (
                      <p className="mt-1 text-xs text-zinc-500">סומן ידנית, ללא ממצאים רשומים</p>
                    ) : (
                      <ul className="mt-1 list-inside list-disc text-xs">
                        {findings.map((f) => (
                          <li key={f.id}>
                            {f.text} ({SEVERITY_LABELS_HE[f.severity as Severity]})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>

            <StatusButtons orderId={order.id} status={status} />
          </div>
        );
      })}
    </div>
  );
}
