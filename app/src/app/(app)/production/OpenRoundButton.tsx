"use client";

import { useState, useTransition } from "react";
import { openRound } from "./actions";

export function OpenRoundButton({ nextNumber }: { nextNumber: number }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);

  return (
    <div>
      <button
        disabled={pending}
        onClick={() => {
          setError(false);
          startTransition(async () => {
            try {
              await openRound();
            } catch (e) {
              // A redirect from the action is how success navigates; anything else is a real failure.
              if (e && typeof e === "object" && "digest" in e) throw e;
              setError(true);
            }
          });
        }}
        className="w-full rounded-xl bg-brand px-5 py-3.5 text-lg font-bold text-white disabled:opacity-60"
      >
        {pending ? "פותח בדיקה..." : `פתיחת בדיקה ${nextNumber}`}
      </button>
      {error && <p className="mt-2 text-sm text-red-600">לא הצלחנו לפתוח בדיקה — נסו שוב</p>}
    </div>
  );
}
