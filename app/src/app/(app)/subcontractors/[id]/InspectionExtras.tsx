"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { fileUrl } from "@/lib/fileUrl";
import { PlusIcon } from "@/components/ui";
import { MAX_SUBCONTRACTOR_PHOTOS } from "@/lib/production";
import {
  deleteSubcontractorPhoto,
  updateSubcontractorDetails,
  updateSubcontractorPhotoNote,
  uploadSubcontractorPhoto,
} from "../actions";

type DetailKey = "productDescription" | "itemCode" | "inspectorName" | "generalText" | "remarks";

// One text field that saves itself when you leave it, skipping the save if
// nothing changed since the last one the server confirmed.
function useDetailField(inspectionId: string, key: DetailKey, initial: string | null) {
  const [value, setValue] = useState(initial ?? "");
  const saved = useRef((initial ?? "").trim());
  const [error, setError] = useState(false);
  const [, startTransition] = useTransition();

  const onBlur = () => {
    const next = value.trim();
    if (next === saved.current) return;
    setError(false);
    startTransition(async () => {
      try {
        await updateSubcontractorDetails(inspectionId, { [key]: next === "" ? null : next });
        saved.current = next;
      } catch {
        setError(true);
      }
    });
  };
  return { value, setValue, onBlur, error };
}

export type Details = {
  productDescription: string | null;
  itemCode: string | null;
  inspectorName: string | null;
  generalText: string | null;
  remarks: string | null;
};

export function GeneralDetailsCard({
  inspectionId,
  readOnly,
  details,
}: {
  inspectionId: string;
  readOnly: boolean;
  details: Details;
}) {
  const description = useDetailField(inspectionId, "productDescription", details.productDescription);
  const code = useDetailField(inspectionId, "itemCode", details.itemCode);
  const inspector = useDetailField(inspectionId, "inspectorName", details.inspectorName);
  const general = useDetailField(inspectionId, "generalText", details.generalText);
  const failed = description.error || code.error || inspector.error || general.error;

  const input = "field";
  return (
    <div className="card">
      <h2 className="mb-3 text-base font-bold text-brand">פרטים כלליים</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-500 sm:col-span-2">
          תיאור המוצר
          <input
            value={description.value}
            readOnly={readOnly}
            onChange={(e) => description.setValue(e.target.value)}
            onBlur={description.onBlur}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-500">
          קוד פריט
          <input
            value={code.value}
            readOnly={readOnly}
            onChange={(e) => code.setValue(e.target.value)}
            onBlur={code.onBlur}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-500">
          שם הבודק/ת
          <input
            value={inspector.value}
            readOnly={readOnly}
            onChange={(e) => inspector.setValue(e.target.value)}
            onBlur={inspector.onBlur}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-500 sm:col-span-2">
          כללי
          <textarea
            rows={3}
            value={general.value}
            readOnly={readOnly}
            onChange={(e) => general.setValue(e.target.value)}
            onBlur={general.onBlur}
            placeholder="מלל חופשי"
            className={input}
          />
        </label>
      </div>
      {failed && <p role="alert" className="mt-2 text-sm text-red-600">השמירה נכשלה — נסו שוב</p>}
    </div>
  );
}

export function RemarksCard({
  inspectionId,
  readOnly,
  remarks,
}: {
  inspectionId: string;
  readOnly: boolean;
  remarks: string | null;
}) {
  const field = useDetailField(inspectionId, "remarks", remarks);
  return (
    <div className="card">
      <h2 className="mb-2 text-base font-bold text-brand">הערות</h2>
      <textarea
        rows={4}
        value={field.value}
        readOnly={readOnly}
        onChange={(e) => field.setValue(e.target.value)}
        onBlur={field.onBlur}
        placeholder="הערות במלל חופשי — יופיעו בסוף הדוח"
        className="field"
      />
      {field.error && <p role="alert" className="mt-2 text-sm text-red-600">השמירה נכשלה — נסו שוב</p>}
    </div>
  );
}

export type PhotoRow = { id: string; url: string; note: string | null };

export function PhotosCard({
  inspectionId,
  readOnly,
  photos,
}: {
  inspectionId: string;
  readOnly: boolean;
  photos: PhotoRow[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("file", file);
      await uploadSubcontractorPhoto(inspectionId, fd);
      router.refresh();
    } catch {
      // Server error messages are hidden in production builds, so use a fixed one.
      setError("העלאת התמונה נכשלה — ודאו שהקובץ הוא תמונה ונסו שוב");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="card">
      <h2 className="mb-3 text-base font-bold text-brand">תמונות</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo) => (
          <div key={photo.id} className="flex flex-col gap-1">
            <div className="overflow-hidden rounded-xl bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl(photo.url)} alt="" className="aspect-square w-full object-cover" />
            </div>
            <input
              placeholder="הערה"
              defaultValue={photo.note ?? ""}
              readOnly={readOnly}
              onBlur={(e) => {
                if ((e.target.value.trim() || null) === (photo.note ?? null)) return;
                startTransition(() => updateSubcontractorPhotoNote(photo.id, e.target.value));
              }}
              className="field min-h-9 px-2.5 py-1 text-xs"
            />
            {!readOnly && (
              <button
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await deleteSubcontractorPhoto(photo.id);
                    router.refresh();
                  })
                }
                className="min-h-9 text-sm text-slate-500 underline underline-offset-2 hover:text-red-600"
              >
                מחיקה
              </button>
            )}
          </div>
        ))}

        {!readOnly && photos.length < MAX_SUBCONTRACTOR_PHOTOS && (
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-white text-slate-500 transition-colors hover:border-brand hover:bg-brand-tint hover:text-brand">
            {uploading ? <span className="text-2xl leading-none">…</span> : <PlusIcon className="size-7" />}
            <span className="text-sm font-medium">הוספת תמונה</span>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={onFileSelected}
            />
          </label>
        )}
      </div>
      {photos.length >= MAX_SUBCONTRACTOR_PHOTOS && (
        <p className="mt-2 text-center text-xs text-slate-500">
          הגעתם למספר המרבי של {MAX_SUBCONTRACTOR_PHOTOS} תמונות
        </p>
      )}
      {error && <p role="alert" className="mt-2 text-center text-sm text-red-600">{error}</p>}
    </div>
  );
}
