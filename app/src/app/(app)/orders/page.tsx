import Link from "next/link";
import { db } from "@/lib/db";
import { toneFromInspections } from "@/lib/inspectionTone";
import { DownloadIcon, PlusIcon } from "@/components/ui";
import { OrdersList, type OrderListRow } from "./OrdersList";

function formatDate(d: Date) {
  return new Intl.DateTimeFormat("he-IL").format(d);
}

export default async function OrdersPage() {
  const orders = await db.purchaseOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { items: true } },
      items: {
        select: {
          inspections: {
            select: {
              inspectionDate: true,
              status: true,
              findings: { select: { text: true, severity: true } },
            },
          },
        },
      },
    },
  });

  // Per-order inspection date shown on this screen = the day the first
  // inspection in the order was actually started, i.e. the earliest
  // inspectionDate across all of the order's items.
  const rows: OrderListRow[] = orders.map((order) => {
    const dates = order.items
      .flatMap((item) => item.inspections)
      .map((i) => i.inspectionDate)
      .filter((d): d is Date => d !== null);
    const minDate = dates.length > 0 ? new Date(Math.min(...dates.map((d) => d.getTime()))) : null;

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      containerNumber: order.containerNumber,
      itemCount: order._count.items,
      inspectionDate: minDate ? formatDate(minDate) : null,
      tone: toneFromInspections(order.items.flatMap((item) => item.inspections)),
      supplierContactStatus: order.supplierContactStatus,
    };
  });

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="text-2xl font-bold text-brand">הזמנות</h1>
        <div className="flex items-center gap-2">
          <a
            href="/export/inspections"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-semibold text-brand ring-1 ring-brand/40 transition-colors hover:bg-brand-tint"
          >
            <DownloadIcon className="size-4" />
            הורדת אקסל
          </a>
          <Link
            href="/orders/import"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
          >
            <PlusIcon className="size-4" />
            ייבוא הזמנה
          </Link>
        </div>
      </div>

      {orders.length === 0 ? (
        <p className="card p-6 text-center text-sm text-slate-500">
          אין עדיין הזמנות במערכת. ניתן לייבא הזמנת רכש חדשה.
        </p>
      ) : (
        <OrdersList orders={rows} />
      )}
    </div>
  );
}
