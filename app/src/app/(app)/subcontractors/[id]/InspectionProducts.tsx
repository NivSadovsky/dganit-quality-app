"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addSubcontractorProduct,
  deleteSubcontractorProduct,
  setSubcontractorInspectionStatus,
  updateSubcontractorProduct,
} from "../actions";
import { MAX_SUBCONTRACTOR_PRODUCTS } from "@/lib/production";

type ProductRow = {
  id: string;
  name: string;
  length: string | null;
  width: string | null;
  thickness: string | null;
  dimensionsStatus: "OK" | "NOT_OK" | null;
  visual: "OK" | "ISSUE" | null;
  visualNote: string | null;
};

export function InspectionProducts({
  inspectionId,
  finished,
  products,
}: {
  inspectionId: string;
  finished: boolean;
  products: ProductRow[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<unknown>) => {
    setError(null);
    startTransition(async () => {
      try {
        await fn();
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "הפעולה נכשלה");
      }
    });
  };

  const canAdd = !finished && products.length < MAX_SUBCONTRACTOR_PRODUCTS;

  return (
    <>
      {finished && (
        <div className="rounded-2xl bg-green-50 p-4 text-center ring-1 ring-green-300">
          <p className="font-semibold text-green-800">הבדיקה הסתיימה</p>
          <button
            disabled={pending}
            onClick={() => run(() => setSubcontractorInspectionStatus(inspectionId, "OPEN"))}
            className="mt-2 text-sm text-green-800 underline"
          >
            פתיחה מחדש לעריכה
          </button>
        </div>
      )}

      {products.map((p, index) => (
        <ProductCard
          key={p.id}
          number={index + 1}
          initial={p}
          readOnly={finished}
          canDelete={!finished && products.length > 1}
          onDelete={() => run(() => deleteSubcontractorProduct(p.id))}
        />
      ))}

      {error && <p className="text-center text-sm text-red-600">{error}</p>}

      {!finished && (
        <div className="fixed bottom-0 left-0 right-0 border-t border-zinc-200 bg-white p-3">
          <div className="mx-auto flex max-w-2xl flex-col gap-1.5">
            <p className="text-center text-xs text-zinc-500">
              {products.length} מתוך {MAX_SUBCONTRACTOR_PRODUCTS} מוצרים
            </p>
            <div className="flex gap-2">
              {canAdd && (
                <button
                  disabled={pending}
                  onClick={() => run(() => addSubcontractorProduct(inspectionId))}
                  className="flex-1 rounded-xl bg-zinc-100 px-4 py-3 font-semibold text-brand disabled:opacity-60"
                >
                  + הוספת מוצר
                </button>
              )}
              <button
                disabled={pending}
                onClick={() => run(() => setSubcontractorInspectionStatus(inspectionId, "FINISHED"))}
                className="flex-1 rounded-xl bg-brand px-4 py-3 font-semibold text-white disabled:opacity-60"
              >
                סיום בדיקה
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ProductCard({
  number,
  initial,
  readOnly,
  canDelete,
  onDelete,
}: {
  number: number;
  initial: ProductRow;
  readOnly: boolean;
  canDelete: boolean;
  onDelete: () => void;
}) {
  const [row, setRow] = useState(initial);
  const [, startTransition] = useTransition();
  const [error, setError] = useState(false);

  // What the server last confirmed (the visible text changes on every keystroke).
  const saved = useRef(initial);

  const save = (patch: Partial<Omit<ProductRow, "id">>) => {
    setRow((r) => ({ ...r, ...patch }));
    setError(false);
    startTransition(async () => {
      try {
        await updateSubcontractorProduct(row.id, patch);
        saved.current = { ...saved.current, ...patch };
      } catch {
        setError(true);
      }
    });
  };

  const saveText = (key: "name" | "length" | "width" | "thickness", value: string) => {
    const next = value.trim();
    if (next === (saved.current[key] ?? "").trim()) return;
    save({ [key]: key === "name" ? next : next === "" ? null : next });
  };

  const tone =
    row.visual === "ISSUE" || row.dimensionsStatus === "NOT_OK"
      ? "bg-red-50 ring-red-300"
      : row.visual === "OK" && row.dimensionsStatus !== null
        ? "bg-green-50 ring-green-300"
        : "bg-white ring-zinc-200";

  return (
    <div className={`rounded-2xl p-4 shadow-sm ring-1 ${tone}`}>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-bold text-brand">מוצר {number}</h2>
        {canDelete && (
          <button onClick={onDelete} className="text-xs text-zinc-400 underline">
            מחיקה
          </button>
        )}
      </div>

      <input
        value={row.name}
        readOnly={readOnly}
        onChange={(e) => setRow((r) => ({ ...r, name: e.target.value }))}
        onBlur={(e) => saveText("name", e.target.value)}
        placeholder="שם המוצר"
        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
      />

      <div className="mb-1 mt-3 flex items-center justify-between gap-2">
        <p className="text-sm font-medium">מידות</p>
        <div className="flex gap-1.5">
          <button
            disabled={readOnly}
            onClick={() => save({ dimensionsStatus: row.dimensionsStatus === "OK" ? null : "OK" })}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
              row.dimensionsStatus === "OK" ? "bg-green-600 text-white" : "bg-zinc-100 text-zinc-700"
            }`}
          >
            תקין
          </button>
          <button
            disabled={readOnly}
            onClick={() =>
              save({ dimensionsStatus: row.dimensionsStatus === "NOT_OK" ? null : "NOT_OK" })
            }
            className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
              row.dimensionsStatus === "NOT_OK" ? "bg-red-600 text-white" : "bg-zinc-100 text-zinc-700"
            }`}
          >
            לא תקין
          </button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["length", "אורך (מ״מ)"],
            ["width", "רוחב (מ״מ)"],
            ["thickness", "עובי (מ״מ)"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex flex-col gap-1 text-xs text-zinc-500">
            {label}
            <input
              value={row[key] ?? ""}
              readOnly={readOnly}
              onChange={(e) => setRow((r) => ({ ...r, [key]: e.target.value }))}
              onBlur={(e) => saveText(key, e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm text-zinc-900"
            />
          </label>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-sm font-medium">בדיקה ויזואלית</span>
        <div className="flex gap-1.5">
          <button
            disabled={readOnly}
            onClick={() => save({ visual: row.visual === "OK" ? null : "OK" })}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
              row.visual === "OK" ? "bg-green-600 text-white" : "bg-zinc-100 text-zinc-700"
            }`}
          >
            תקין
          </button>
          <button
            disabled={readOnly}
            onClick={() => save({ visual: row.visual === "ISSUE" ? null : "ISSUE" })}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
              row.visual === "ISSUE" ? "bg-red-600 text-white" : "bg-zinc-100 text-zinc-700"
            }`}
          >
            לא תקין
          </button>
        </div>
      </div>
      {row.visual === "ISSUE" && (
        <textarea
          rows={3}
          value={row.visualNote ?? ""}
          readOnly={readOnly}
          onChange={(e) => setRow((r) => ({ ...r, visualNote: e.target.value }))}
          onBlur={(e) => {
            const v = e.target.value.trim() === "" ? null : e.target.value.trim();
            if (v !== (saved.current.visualNote ?? null)) save({ visualNote: v });
          }}
          placeholder="מה נמצא בבדיקה הוויזואלית?"
          className="mt-2 w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-sm"
        />
      )}
      {error && <p className="mt-2 text-xs text-red-600">השמירה נכשלה — נסו שוב</p>}
    </div>
  );
}
