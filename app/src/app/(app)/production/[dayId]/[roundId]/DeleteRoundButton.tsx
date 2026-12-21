"use client";

import { useState, useTransition } from "react";
import { deleteLastRound } from "../../actions";

export function DeleteRoundButton({ roundId, number }: { roundId: string; number: number }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-red-200">
      {confirming && (
        <p className="mb-3 text-sm font-medium text-red-700">
          למחוק את בדיקה {number} על כל מה שנרשם בה? לא ניתן לשחזר.
        </p>
      )}
      <div className="flex gap-2">
        {confirming && (
          <button
            disabled={pending}
            onClick={() => setConfirming(false)}
            className="rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-700"
          >
            ביטול
          </button>
        )}
        <button
          disabled={pending}
          onClick={() =>
            confirming ? startTransition(() => deleteLastRound(roundId)) : setConfirming(true)
          }
          className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? "מוחק..." : confirming ? "אישור מחיקה" : `מחיקת בדיקה ${number}`}
        </button>
      </div>
    </div>
  );
}
