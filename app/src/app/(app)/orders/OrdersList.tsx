"use client";

import { useState } from "react";
import Link from "next/link";
import { TONE_CLASSES, type Tone } from "@/lib/inspectionTone";
import { SUPPLIER_CONTACT_LABELS_HE, type SupplierContactStatus } from "@/lib/constants";
import { AlertIcon, CheckCircleIcon, ChevronIcon, Pill, type Tone as PillTone } from "@/components/ui";

export type OrderListRow = {
  id: string;
  orderNumber: string;
  containerNumber: string | null;
  itemCount: number;
  inspectionDate: string | null; // pre-formatted, he-IL
  tone: Tone | null; // from closed inspections: "bad" = medium/high finding, "ok" otherwise
  supplierContactStatus: string | null;
};

const SUPPLIER_PILL: Record<SupplierContactStatus, PillTone> = {
  NEEDED: "bad",
  CONTACTED: "warn",
  RESOLVED: "ok",
};

export function OrdersList({ orders }: { orders: OrderListRow[] }) {
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = q
    ? orders.filter((o) =>
        [o.orderNumber, o.containerNumber ?? "", o.inspectionDate ?? ""].some((f) =>
          f.toLowerCase().includes(q)
        )
      )
    : orders;

  return (
    <div className="flex flex-col gap-3">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="חיפוש לפי מספר הזמנה, מכולה, או תאריך"
        aria-label="חיפוש הזמנות"
        className="field"
      />

      {filtered.length === 0 && (
        <p className="card text-center text-sm text-slate-500">לא נמצאו הזמנות תואמות.</p>
      )}

      <div className="flex flex-col gap-2">
        {filtered.map((order) => (
          <Link
            key={order.id}
            href={`/orders/${order.id}`}
            className={`flex items-center gap-3 rounded-2xl p-4 shadow-sm ring-1 transition-shadow hover:shadow-md ${
              order.tone ? TONE_CLASSES[order.tone] : "bg-white ring-slate-200"
            }`}
          >
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-base font-semibold leading-6">
                {order.tone === "ok" && (
                  <CheckCircleIcon className="size-5 shrink-0 text-green-600" />
                )}
                {order.tone === "bad" && <AlertIcon className="size-5 shrink-0 text-red-600" />}
                <span className="tabular">הזמנה {order.orderNumber}</span>
              </p>
              {/* Each value in its own isolated element: a Latin container number
                  next to digits otherwise scrambles the order of a joined RTL string. */}
              {order.containerNumber && (
                <p className="mt-0.5 text-sm text-slate-500">
                  מכולה: <bdi className="tabular">{order.containerNumber}</bdi>
                </p>
              )}
              {order.inspectionDate && (
                <p className="text-sm text-slate-500">
                  תאריך בדיקה: <bdi className="tabular">{order.inspectionDate}</bdi>
                </p>
              )}
              {order.supplierContactStatus && (
                <div className="mt-2">
                  <Pill tone={SUPPLIER_PILL[order.supplierContactStatus as SupplierContactStatus]}>
                    {SUPPLIER_CONTACT_LABELS_HE[order.supplierContactStatus as SupplierContactStatus]}
                  </Pill>
                </div>
              )}
            </div>
            <span className="shrink-0 text-xs text-slate-500">{order.itemCount} פריטים</span>
            <ChevronIcon className="size-5 shrink-0 text-slate-400" />
          </Link>
        ))}
      </div>
    </div>
  );
}
