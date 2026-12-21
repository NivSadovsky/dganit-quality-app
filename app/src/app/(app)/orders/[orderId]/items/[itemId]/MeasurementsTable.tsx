"use client";

import { useTransition } from "react";
import type { InspectionMeasurement } from "@/generated/prisma/client";
import { addMeasurementRow, updateMeasurementRow, deleteMeasurementRow } from "./actions";
import { MEASUREMENT_COLORS, MEASUREMENT_COLUMNS, type ProductType } from "@/lib/constants";

export function MeasurementsTable({
  inspectionId,
  productType,
  rows,
}: {
  inspectionId: string;
  productType: ProductType;
  rows: InspectionMeasurement[];
}) {
  const [pending, startTransition] = useTransition();
  const columns = MEASUREMENT_COLUMNS[productType];

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <h2 className="mb-3 font-bold text-brand">מידות ומשקלים</h2>
      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <div key={row.id} className="grid items-center gap-1.5" style={{ gridTemplateColumns: `repeat(${columns.length + 1}, minmax(0, 1fr))` }}>
            {columns.map((col) =>
              col.kind === "color" ? (
                <select
                  key={col.key}
                  defaultValue={row[col.key] ?? ""}
                  onChange={(e) =>
                    startTransition(() =>
                      updateMeasurementRow(row.id, {
                        [col.key]: e.target.value || null,
                      } as Parameters<typeof updateMeasurementRow>[1])
                    )
                  }
                  className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                >
                  <option value="">צבע</option>
                  {MEASUREMENT_COLORS.map((c) => (
                    <option key={c.he} value={c.he}>
                      {c.he}
                    </option>
                  ))}
                </select>
              ) : col.kind === "text" ? (
                <input
                  key={col.key}
                  placeholder={col.labelHe}
                  defaultValue={row[col.key] ?? ""}
                  onBlur={(e) =>
                    startTransition(() =>
                      updateMeasurementRow(row.id, {
                        [col.key]: e.target.value || null,
                      } as Parameters<typeof updateMeasurementRow>[1])
                    )
                  }
                  className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                />
              ) : (
                <NumInput
                  key={col.key}
                  placeholder={col.labelHe}
                  defaultValue={row[col.key] as number | null}
                  onSave={(v) =>
                    updateMeasurementRow(row.id, {
                      [col.key]: v,
                    } as Parameters<typeof updateMeasurementRow>[1])
                  }
                />
              )
            )}
            <button
              disabled={pending}
              onClick={() => startTransition(() => deleteMeasurementRow(row.id))}
              className="rounded-lg bg-slate-100 px-2 py-1.5 text-xs text-slate-500"
            >
              מחיקה
            </button>
          </div>
        ))}
      </div>
      <button
        disabled={pending}
        onClick={() => startTransition(() => addMeasurementRow(inspectionId))}
        className="mt-3 w-full rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-brand"
      >
        + הוספת שורה
      </button>
    </div>
  );
}

function NumInput({
  placeholder,
  defaultValue,
  onSave,
}: {
  placeholder: string;
  defaultValue: number | null;
  onSave: (v: number | null) => void;
}) {
  return (
    <input
      type="number"
      placeholder={placeholder}
      defaultValue={defaultValue ?? ""}
      onBlur={(e) => onSave(e.target.value === "" ? null : Number(e.target.value))}
      className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
    />
  );
}
