"use client";

import { useTransition } from "react";
import { setOrderSupplierStatus } from "./actions";
import type { SupplierContactStatus } from "@/lib/constants";

export function StatusButtons({
  orderId,
  status,
}: {
  orderId: string;
  status: SupplierContactStatus;
}) {
  const [pending, startTransition] = useTransition();
  const set = (next: SupplierContactStatus) =>
    startTransition(() => setOrderSupplierStatus(orderId, next));

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {status === "NEEDED" && (
        <button
          disabled={pending}
          onClick={() => set("CONTACTED")}
          className="min-h-11 rounded-xl bg-amber-400 px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-amber-300 disabled:opacity-60"
        >
          נעשתה פנייה לספק
        </button>
      )}
      {status === "CONTACTED" && (
        <>
          <button
            disabled={pending}
            onClick={() => set("RESOLVED")}
            className="min-h-11 rounded-xl bg-green-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-60"
          >
            הטיפול הושלם
          </button>
          <button
            disabled={pending}
            onClick={() => set("NEEDED")}
            className="min-h-11 rounded-xl bg-white px-4 text-sm font-medium text-slate-700 ring-1 ring-slate-300 transition-colors hover:bg-slate-50 disabled:opacity-60"
          >
            חזרה ל&quot;נדרשת פנייה&quot;
          </button>
        </>
      )}
      {status === "RESOLVED" && (
        <button
          disabled={pending}
          onClick={() => set("NEEDED")}
          className="min-h-11 rounded-xl bg-white px-4 text-sm font-medium text-slate-700 ring-1 ring-slate-300 transition-colors hover:bg-slate-50 disabled:opacity-60"
        >
          פתיחה מחדש
        </button>
      )}
    </div>
  );
}
