"use client";

import { useState, useTransition } from "react";
import { openRound } from "./actions";
import { PlusIcon } from "@/components/ui";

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
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-lg font-bold text-white shadow-sm transition-colors hover:bg-brand-dark active:bg-brand-dark disabled:opacity-60"
      >
        {!pending && <PlusIcon className="size-5" />}
        {pending ? "פותח בדיקה..." : `פתיחת בדיקה ${nextNumber}`}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          לא הצלחנו לפתוח בדיקה — נסו שוב
        </p>
      )}
    </div>
  );
}
