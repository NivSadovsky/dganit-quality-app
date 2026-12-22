"use client";

import { useRef, useState, useTransition } from "react";
import { addFabricType, updateCheck } from "../../actions";
import { formatIsraelTime } from "@/lib/israelTime";
import { PRODUCTION_CHECKS, type CheckState } from "@/lib/production";
import { AlertIcon, CheckCircleIcon, OkNotOk, Switch } from "@/components/ui";

export type CheckRow = {
  id: string;
  machineName: string;
  workerName: string | null;
  inactive: boolean;
  fabricType: string | null;
  checkedAt: string | null; // ISO
  edges: CheckState | null;
  edgesNote: string | null;
  welding: CheckState | null;
  weldingNote: string | null;
  holes: CheckState | null;
  holesNote: string | null;
  length: string | null;
  width: string | null;
  thickness: string | null;
};

const ADD_NEW = "__add__";

export function RoundChecks({
  checks,
  fabricTypes,
}: {
  checks: CheckRow[];
  fabricTypes: string[];
}) {
  // Shared so a fabric type added on one machine shows up on all the others.
  const [fabrics, setFabrics] = useState(fabricTypes);

  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:items-start">
      {checks.map((c) => (
        <MachineCard
          key={c.id}
          initial={c}
          fabrics={fabrics}
          onFabricAdded={(name) =>
            setFabrics((prev) => (prev.includes(name) ? prev : [...prev, name]))
          }
        />
      ))}
    </div>
  );
}

function MachineCard({
  initial,
  fabrics,
  onFabricAdded,
}: {
  initial: CheckRow;
  fabrics: string[];
  onFabricAdded: (name: string) => void;
}) {
  const [row, setRow] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);
  const [addingFabric, setAddingFabric] = useState(false);
  const [newFabric, setNewFabric] = useState("");

  // What the server last confirmed, to skip saves when nothing really changed
  // (the visible text is updated on every keystroke, so it can't be used).
  const saved = useRef(initial);

  type Patch = Partial<
    Pick<
      CheckRow,
      | "workerName"
      | "inactive"
      | "fabricType"
      | "edges"
      | "edgesNote"
      | "welding"
      | "weldingNote"
      | "holes"
      | "holesNote"
      | "length"
      | "width"
      | "thickness"
    >
  >;

  const save = (patch: Patch) => {
    setRow((r) => ({ ...r, ...patch }));
    setError(false);
    startTransition(async () => {
      try {
        const res = await updateCheck(row.id, patch);
        saved.current = { ...saved.current, ...patch };
        setRow((r) => ({ ...r, checkedAt: res.checkedAt }));
      } catch {
        setError(true);
      }
    });
  };

  const saveText = (key: "length" | "width" | "thickness" | "workerName", value: string) => {
    const next = value.trim() === "" ? null : value.trim();
    if (next === (saved.current[key] ?? null)) return;
    save({ [key]: next });
  };

  const onFabricSelect = (value: string) => {
    if (value === ADD_NEW) {
      setAddingFabric(true);
      return;
    }
    save({ fabricType: value === "" ? null : value });
  };

  const saveNewFabric = () => {
    const name = newFabric.trim();
    if (!name) return;
    startTransition(async () => {
      try {
        const saved = await addFabricType(name);
        onFabricAdded(saved);
        setAddingFabric(false);
        setNewFabric("");
        save({ fabricType: saved });
      } catch {
        setError(true);
      }
    });
  };

  const states = PRODUCTION_CHECKS.map((c) => row[c.key]);
  const hasProblem = states.includes("NOT_OK");
  const allOk = states.every((s) => s === "OK");
  const tone = row.inactive
    ? "bg-slate-100 ring-slate-200"
    : hasProblem
      ? "bg-red-50 ring-red-200"
      : allOk
        ? "bg-green-50 ring-green-200"
        : "bg-white ring-slate-200";

  const time = row.checkedAt ? formatIsraelTime(new Date(row.checkedAt)) : "";
  // A type that was selected earlier must stay selectable even if it is no
  // longer in the list.
  const options = row.fabricType && !fabrics.includes(row.fabricType) ? [...fabrics, row.fabricType] : fabrics;

  return (
    <section aria-label={row.machineName} className={`rounded-2xl p-4 shadow-sm ring-1 ${tone}`}>
      <div className="flex items-center gap-2.5">
        <h2 className={`text-lg font-bold ${row.inactive ? "text-slate-500" : "text-brand"}`}>
          {row.machineName}
        </h2>
        {!row.inactive && hasProblem && <AlertIcon className="size-5 text-red-600" />}
        {!row.inactive && !hasProblem && allOk && <CheckCircleIcon className="size-5 text-green-600" />}
        {time && !row.inactive && (
          <span className="tabular rounded-md bg-white px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
            {time}
          </span>
        )}
        <div className="ms-auto">
          <Switch label="לא פעיל" checked={row.inactive} onChange={(next) => save({ inactive: next })} />
        </div>
      </div>

      {!row.inactive && (
        <div className="mt-2 flex flex-col gap-4">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              value={row.workerName ?? ""}
              onChange={(e) => setRow((r) => ({ ...r, workerName: e.target.value }))}
              onBlur={(e) => saveText("workerName", e.target.value)}
              placeholder="שם עובדת"
              aria-label="שם עובדת"
              className="field"
            />
            <select
              value={row.fabricType ?? ""}
              onChange={(e) => onFabricSelect(e.target.value)}
              aria-label="סוג בד"
              className="field"
            >
              <option value="">סוג בד</option>
              {options.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
              <option value={ADD_NEW}>➕ הוספת סוג בד חדש…</option>
            </select>
            {addingFabric && (
              <div className="flex gap-2 sm:col-span-2">
                <input
                  autoFocus
                  value={newFabric}
                  onChange={(e) => setNewFabric(e.target.value)}
                  placeholder="שם סוג הבד החדש"
                  className="field min-w-0 flex-1"
                />
                <button
                  disabled={pending || !newFabric.trim()}
                  onClick={saveNewFabric}
                  className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
                >
                  שמירה
                </button>
                <button
                  onClick={() => {
                    setAddingFabric(false);
                    setNewFabric("");
                  }}
                  className="min-h-11 rounded-xl bg-slate-100 px-4 text-sm font-medium text-slate-700 hover:bg-slate-200"
                >
                  ביטול
                </button>
              </div>
            )}
          </div>

          <div className="divide-y divide-slate-200/80 rounded-xl bg-white/70 px-3 ring-1 ring-black/5">
            {PRODUCTION_CHECKS.map((c) => {
              const state = row[c.key];
              return (
                <div key={c.key} className="py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-800">{c.label}</span>
                    <OkNotOk
                      value={state}
                      onChange={(next) => save({ [c.key]: state === next ? null : next })}
                    />
                  </div>
                  {state === "NOT_OK" && (
                    <textarea
                      rows={2}
                      value={row[c.noteKey] ?? ""}
                      onChange={(e) => setRow((r) => ({ ...r, [c.noteKey]: e.target.value }))}
                      onBlur={(e) => {
                        const v = e.target.value.trim() === "" ? null : e.target.value.trim();
                        if (v !== (saved.current[c.noteKey] ?? null)) save({ [c.noteKey]: v });
                      }}
                      placeholder="מה הבעיה?"
                      aria-label={`${c.label} — מה הבעיה?`}
                      className="field mt-2 border-red-300"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <p className="mb-1.5 text-sm font-semibold text-slate-800">מידות המוצר</p>
            <div className="grid grid-cols-3 gap-2">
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
                    onChange={(e) => setRow((r) => ({ ...r, [key]: e.target.value }))}
                    onBlur={(e) => saveText(key, e.target.value)}
                    className="field tabular px-2.5 text-center"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          השמירה נכשלה — נסו שוב
        </p>
      )}
    </section>
  );
}
