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
          className="rounded-lg bg-yellow-400 px-3 py-2 text-sm font-semibold text-zinc-900 disabled:opacity-60"
        >
          נעשתה פנייה לספק
        </button>
      )}
      {status === "CONTACTED" && (
        <>
          <button
            disabled={pending}
            onClick={() => set("RESOLVED")}
            className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            הטיפול הושלם
          </button>
          <button
            disabled={pending}
            onClick={() => set("NEEDED")}
            className="rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-700 disabled:opacity-60"
          >
            חזרה ל&quot;נדרשת פנייה&quot;
          </button>
        </>
      )}
      {status === "RESOLVED" && (
        <button
          disabled={pending}
          onClick={() => set("NEEDED")}
          className="rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-700 disabled:opacity-60"
        >
          פתיחה מחדש
        </button>
      )}
    </div>
  );
}
