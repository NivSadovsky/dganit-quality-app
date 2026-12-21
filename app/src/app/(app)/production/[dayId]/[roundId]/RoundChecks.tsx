"use client";

import { useRef, useState, useTransition } from "react";
import { addFabricType, updateCheck } from "../../actions";
import { formatIsraelTime } from "@/lib/israelTime";
import { PRODUCTION_CHECKS, type CheckState } from "@/lib/production";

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
    <div className="grid gap-3 sm:grid-cols-2">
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
  const tone = row.inactive
    ? "bg-zinc-50 ring-zinc-200"
    : states.includes("NOT_OK")
      ? "bg-red-50 ring-red-300"
      : states.every((s) => s === "OK")
        ? "bg-green-50 ring-green-300"
        : "bg-white ring-zinc-200";

  const time = row.checkedAt ? formatIsraelTime(new Date(row.checkedAt)) : "";
  // A type that was selected earlier must stay selectable even if it is no
  // longer in the list.
  const options = row.fabricType && !fabrics.includes(row.fabricType) ? [...fabrics, row.fabricType] : fabrics;

  return (
    <div className={`rounded-2xl p-4 shadow-sm ring-1 ${tone}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-brand">{row.machineName}</h2>
        <div className="flex items-center gap-3 text-sm">
          {time && <span className="rounded-lg bg-white/70 px-2 py-0.5 text-zinc-600">{time}</span>}
          <label className="flex items-center gap-1.5 text-zinc-600">
            <input
              type="checkbox"
              checked={row.inactive}
              onChange={(e) => save({ inactive: e.target.checked })}
              className="h-5 w-5 accent-zinc-600"
            />
            לא פעיל
          </label>
        </div>
      </div>

      <input
        value={row.workerName ?? ""}
        onChange={(e) => setRow((r) => ({ ...r, workerName: e.target.value }))}
        onBlur={(e) => saveText("workerName", e.target.value)}
        placeholder="שם עובדת"
        className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
      />

      {!row.inactive && (
        <div className="mt-3 flex flex-col gap-3">
          <div>
            <select
              value={row.fabricType ?? ""}
              onChange={(e) => onFabricSelect(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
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
              <div className="mt-2 flex gap-2">
                <input
                  autoFocus
                  value={newFabric}
                  onChange={(e) => setNewFabric(e.target.value)}
                  placeholder="שם סוג הבד החדש"
                  className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
                <button
                  disabled={pending || !newFabric.trim()}
                  onClick={saveNewFabric}
                  className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  שמירה
                </button>
                <button
                  onClick={() => {
                    setAddingFabric(false);
                    setNewFabric("");
                  }}
                  className="rounded-lg bg-zinc-100 px-3 py-2 text-sm"
                >
                  ביטול
                </button>
              </div>
            )}
          </div>

          {PRODUCTION_CHECKS.map((c) => {
            const state = row[c.key];
            const setState = (next: "OK" | "NOT_OK") => save({ [c.key]: state === next ? null : next });
            return (
              <div key={c.key} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{c.label}</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => setState("OK")}
                      className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
                        state === "OK" ? "bg-green-600 text-white" : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      תקין
                    </button>
                    <button
                      onClick={() => setState("NOT_OK")}
                      className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
                        state === "NOT_OK" ? "bg-red-600 text-white" : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      לא תקין
                    </button>
                  </div>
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
                    className="w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-sm"
                  />
                )}
              </div>
            );
          })}

          <div>
            <p className="mb-1 text-sm font-medium">מידות המוצר</p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["length", "אורך"],
                  ["width", "רוחב"],
                  ["thickness", "עובי"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex flex-col gap-1 text-xs text-zinc-500">
                  {label}
                  <input
                    value={row[key] ?? ""}
                    onChange={(e) => setRow((r) => ({ ...r, [key]: e.target.value }))}
                    onBlur={(e) => saveText(key, e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2 py-2 text-sm text-zinc-900"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">השמירה נכשלה — נסו שוב</p>}
    </div>
  );
}
