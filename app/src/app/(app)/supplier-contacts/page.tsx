import Link from "next/link";
import { db } from "@/lib/db";
import {
  SEVERITY_LABELS_HE,
  SUPPLIER_CONTACT_LABELS_HE,
  type Severity,
  type SupplierContactStatus,
} from "@/lib/constants";
import { StatusButtons } from "./StatusButtons";
import { BackLink, Pill, type Tone as PillTone } from "@/components/ui";

const ORDER: Record<string, number> = { NEEDED: 0, CONTACTED: 1, RESOLVED: 2 };

const CARD: Record<SupplierContactStatus, string> = {
  NEEDED: "bg-red-50 ring-red-200",
  CONTACTED: "bg-amber-50 ring-amber-200",
  RESOLVED: "bg-green-50 ring-green-200",
};

const PILL: Record<SupplierContactStatus, PillTone> = {
  NEEDED: "bad",
  CONTACTED: "warn",
  RESOLVED: "ok",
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
      <BackLink href="/orders">חזרה לרשימת ההזמנות</BackLink>
      <h1 className="text-2xl font-bold text-brand">פניות לספקים</h1>

      {orders.length === 0 && (
        <p className="card p-6 text-center text-sm text-slate-500">
          אין כרגע הזמנות שסומנו לפנייה לספק.
        </p>
      )}

      {orders.map((order) => {
        const status = order.supplierContactStatus as SupplierContactStatus;
        const flagged = order.items.flatMap((item) =>
          item.inspections.map((inspection) => ({ item, inspection }))
        );
        return (
          <section
            key={order.id}
            aria-label={`הזמנה ${order.orderNumber}`}
            className={`rounded-2xl p-4 shadow-sm ring-1 ${CARD[status]}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  href={`/orders/${order.id}`}
                  className="tabular text-lg font-bold text-brand hover:underline"
                >
                  הזמנה {order.orderNumber}
                </Link>
                {order.containerNumber && (
                  <p className="text-sm text-slate-500">
                    מכולה: <bdi className="tabular">{order.containerNumber}</bdi>
                  </p>
                )}
              </div>
              <Pill tone={PILL[status]}>{SUPPLIER_CONTACT_LABELS_HE[status]}</Pill>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {flagged.map(({ item, inspection }) => {
                const findings = inspection.findings.filter((f) => f.text.trim() !== "");
                return (
                  <div key={inspection.id} className="rounded-xl bg-white/80 p-3 ring-1 ring-black/5">
                    <Link
                      href={`/orders/${order.id}/items/${item.id}`}
                      className="font-semibold text-slate-900 hover:text-brand hover:underline"
                    >
                      {inspection.productDescription}
                    </Link>
                    <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-slate-500">
                      <bdi className="tabular">
                        {inspection.itemCodeSadovsky ?? item.itemCode ?? "ללא קוד פריט"}
                      </bdi>
                      {inspection.supplierName && <span>ספק: {inspection.supplierName}</span>}
                    </p>
                    {findings.length === 0 ? (
                      <p className="mt-1.5 text-sm text-slate-500">סומן ידנית, ללא ממצאים רשומים</p>
                    ) : (
                      <ul className="mt-1.5 list-inside list-disc text-sm text-slate-800">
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
          </section>
        );
      })}
    </div>
  );
}
