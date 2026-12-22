"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addSubcontractorProduct,
  deleteSubcontractorPhoto,
  deleteSubcontractorProduct,
  setSubcontractorInspectionStatus,
  updateSubcontractorProduct,
  uploadSubcontractorPhoto,
} from "../actions";
import { MAX_PRODUCT_PHOTOS, MAX_SUBCONTRACTOR_PRODUCTS } from "@/lib/production";
import { fileUrl } from "@/lib/fileUrl";
import { AlertIcon, CheckCircleIcon, OkNotOk, PlusIcon } from "@/components/ui";

type ProductRow = {
  id: string;
  name: string;
  length: string | null;
  width: string | null;
  thickness: string | null;
  dimensionsStatus: "OK" | "NOT_OK" | null;
  visual: "OK" | "ISSUE" | null;
  visualNote: string | null;
  photos: { id: string; url: string }[];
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
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-green-50 p-4 ring-1 ring-green-200">
          <p className="flex items-center gap-2 font-semibold text-green-800">
            <CheckCircleIcon className="size-5" />
            הבדיקה הסתיימה
          </p>
          <button
            disabled={pending}
            onClick={() => run(() => setSubcontractorInspectionStatus(inspectionId, "OPEN"))}
            className="min-h-11 rounded-xl bg-white px-4 text-sm font-semibold text-green-800 ring-1 ring-green-300 transition-colors hover:bg-green-100"
          >
            פתיחה מחדש לעריכה
          </button>
        </div>
      )}

      {products.map((p, index) => (
        <ProductCard
          key={p.id}
          number={index + 1}
          inspectionId={inspectionId}
          initial={p}
          photos={p.photos}
          readOnly={finished}
          canDelete={!finished && products.length > 1}
          onDelete={() => run(() => deleteSubcontractorProduct(p.id))}
        />
      ))}

      {error && (
        <p role="alert" className="text-center text-sm text-red-600">
          {error}
        </p>
      )}

      {!finished && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
          <div className="mx-auto flex max-w-2xl flex-col gap-1.5">
            <p className="tabular text-center text-xs text-slate-500">
              {products.length} מתוך {MAX_SUBCONTRACTOR_PRODUCTS} מוצרים
            </p>
            <div className="flex gap-2">
              {canAdd && (
                <button
                  disabled={pending}
                  onClick={() => run(() => addSubcontractorProduct(inspectionId))}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-tint px-4 font-semibold text-brand transition-colors hover:bg-slate-200 disabled:opacity-60"
                >
                  <PlusIcon className="size-4" />
                  הוספת מוצר
                </button>
              )}
              <button
                disabled={pending}
                onClick={() => run(() => setSubcontractorInspectionStatus(inspectionId, "FINISHED"))}
                className="min-h-12 flex-1 rounded-xl bg-brand px-4 font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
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
  inspectionId,
  number,
  initial,
  photos,
  readOnly,
  canDelete,
  onDelete,
}: {
  inspectionId: string;
  number: number;
  initial: ProductRow;
  photos: ProductRow["photos"];
  readOnly: boolean;
  canDelete: boolean;
  onDelete: () => void;
}) {
  const [row, setRow] = useState(initial);
  const [, startTransition] = useTransition();
  const [error, setError] = useState(false);

  // What the server last confirmed (the visible text changes on every keystroke).
  const saved = useRef(initial);

  const save = (patch: Partial<Omit<ProductRow, "id" | "photos">>) => {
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

  const hasProblem = row.visual === "ISSUE" || row.dimensionsStatus === "NOT_OK";
  const allOk = row.visual === "OK" && row.dimensionsStatus === "OK";
  const tone = hasProblem
    ? "bg-red-50 ring-red-200"
    : allOk
      ? "bg-green-50 ring-green-200"
      : "bg-white ring-slate-200";

  return (
    <section aria-label={`מוצר ${number}`} className={`rounded-2xl p-4 shadow-sm ring-1 ${tone}`}>
      <div className="mb-3 flex items-center gap-2">
        <h2 className="text-base font-bold text-brand">מוצר {number}</h2>
        {hasProblem && <AlertIcon className="size-5 text-red-600" />}
        {!hasProblem && allOk && <CheckCircleIcon className="size-5 text-green-600" />}
        {canDelete && (
          <button
            onClick={onDelete}
            className="ms-auto min-h-9 rounded-lg px-2 text-sm text-slate-500 underline underline-offset-2 hover:text-red-600"
          >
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
        aria-label="שם המוצר"
        className="field"
      />

      <div className="mt-4 rounded-xl bg-white/70 p-3 ring-1 ring-black/5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-800">מידות</p>
          <OkNotOk
            value={row.dimensionsStatus}
            disabled={readOnly}
            onChange={(next) => save({ dimensionsStatus: row.dimensionsStatus === next ? null : next })}
          />
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {(
            [
              ["length", "אורך (מ״מ)"],
              ["width", "רוחב (מ״מ)"],
              ["thickness", "עובי (מ״מ)"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex flex-col gap-1 text-xs font-medium text-slate-500">
              {label}
              <input
                value={row[key] ?? ""}
                readOnly={readOnly}
                onChange={(e) => setRow((r) => ({ ...r, [key]: e.target.value }))}
                onBlur={(e) => saveText(key, e.target.value)}
                className="field tabular px-2.5 text-center"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="mt-2 rounded-xl bg-white/70 px-3 py-2 ring-1 ring-black/5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-800">בדיקה ויזואלית</span>
          <OkNotOk
            value={row.visual === "ISSUE" ? "NOT_OK" : row.visual}
            disabled={readOnly}
            onChange={(next) => {
              const target = next === "NOT_OK" ? "ISSUE" : "OK";
              save({ visual: row.visual === target ? null : target });
            }}
          />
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
            aria-label="מה נמצא בבדיקה הוויזואלית?"
            className="field mt-2 border-red-300"
          />
        )}
      </div>
      <ProductPhotos
        inspectionId={inspectionId}
        productId={initial.id}
        photos={photos}
        readOnly={readOnly}
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          השמירה נכשלה — נסו שוב
        </p>
      )}
    </section>
  );
}

function ProductPhotos({
  inspectionId,
  productId,
  photos,
  readOnly,
}: {
  inspectionId: string;
  productId: string;
  photos: ProductRow["photos"];
  readOnly: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const canAdd = !readOnly && photos.length < MAX_PRODUCT_PHOTOS;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(false);
    try {
      await fn();
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const upload = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    const data = new FormData();
    data.set("file", file);
    input.value = "";
    void run(() => uploadSubcontractorPhoto(inspectionId, data, productId));
  };

  if (!canAdd && photos.length === 0) return null;

  return (
    <div className="mt-2">
      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((photo) => (
            <div key={photo.id} className="flex flex-col">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl(photo.url)}
                alt=""
                className="aspect-square w-full rounded-xl bg-slate-100 object-cover"
              />
              {!readOnly && (
                <button
                  disabled={busy}
                  onClick={() => void run(() => deleteSubcontractorPhoto(photo.id))}
                  className="min-h-9 text-sm text-slate-500 underline underline-offset-2 hover:text-red-600"
                >
                  מחיקת תמונה
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {canAdd && (
        <label className="mt-2 flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-white text-sm font-medium text-slate-600 transition-colors hover:border-brand hover:text-brand">
          <PlusIcon className="size-4" />
          {busy ? "מעלה תמונה…" : "הוספת תמונה למוצר"}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={busy}
            onChange={(e) => upload(e.target)}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="mt-1 text-center text-sm text-red-600">
          פעולת התמונה נכשלה, נסו שוב
        </p>
      )}
    </div>
  );
}
