"use client";

import { useTransition } from "react";
import { setSupplierContactNeeded } from "./actions";

export function SupplierContactToggle({
  inspectionId,
  needed,
}: {
  inspectionId: string;
  needed: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <label
      className={`flex items-center justify-between gap-3 rounded-2xl p-4 shadow-sm ring-1 ${
        needed ? "bg-red-50 ring-red-300" : "bg-white ring-slate-200"
      }`}
    >
      <div>
        <p className="font-bold text-brand">נדרשת פנייה לספק</p>
        <p className="text-xs text-slate-500">
          מסומן אוטומטית בממצא בדרגה בינונית ומעלה. ניתן להפעיל או לכבות ידנית בכל מצב.
        </p>
      </div>
      <input
        type="checkbox"
        checked={needed}
        disabled={pending}
        onChange={(e) => startTransition(() => setSupplierContactNeeded(inspectionId, e.target.checked))}
        className="h-6 w-6 shrink-0 accent-red-600"
      />
    </label>
  );
}
