"use client";

import { useState, useTransition } from "react";
import { updateRoundRemarks } from "../../actions";

export function RoundRemarks({ roundId, initial }: { roundId: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [, startTransition] = useTransition();

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
      <h2 className="mb-2 font-bold text-brand">הערות</h2>
      <textarea
        rows={4}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          if (value.trim() === saved.trim()) return;
          setSaved(value);
          startTransition(() => updateRoundRemarks(roundId, value));
        }}
        placeholder="הערות חופשיות לבדיקה (למשל: מכונה 9 — קצוות דוקרים, דווח לאוקסנה)"
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
      />
    </div>
  );
}
