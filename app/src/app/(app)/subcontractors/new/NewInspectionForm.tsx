"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { startSubcontractorInspection } from "../actions";
import { PlusIcon } from "@/components/ui";

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="min-h-14 w-full rounded-2xl bg-brand px-5 text-lg font-bold text-white shadow-sm transition-colors hover:bg-brand-dark disabled:opacity-50"
    >
      {pending ? "פותח בדיקה..." : "התחלת בדיקה"}
    </button>
  );
}

const ADD_NEW = "__add__";

export function NewInspectionForm({
  today,
  subcontractors,
}: {
  today: string;
  subcontractors: string[];
}) {
  const [selected, setSelected] = useState("");
  const [newName, setNewName] = useState("");
  const adding = selected === ADD_NEW;
  const name = adding ? newName.trim() : selected;

  return (
    <form
      action={startSubcontractorInspection}
      className="card flex flex-col gap-5"
    >
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-slate-600">תאריך הבדיקה</span>
        <input
          type="date"
          name="date"
          defaultValue={today}
          required
          className="field"
        />
      </label>

      <div className="flex flex-col gap-2 text-sm">
        <span className="font-medium text-slate-600">קבלן</span>
        <div className="flex flex-wrap gap-2">
          {subcontractors.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => setSelected(s)}
              aria-pressed={selected === s}
              className={`min-h-11 rounded-xl px-4 font-semibold transition-colors ${
                selected === s ? "bg-brand text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {s}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelected(ADD_NEW)}
            aria-pressed={adding}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 font-semibold transition-colors ${
              adding ? "bg-brand text-white" : "bg-brand-tint text-brand hover:bg-slate-200"
            }`}
          >
            <PlusIcon className="size-4" />
            קבלן חדש
          </button>
        </div>
        {adding && (
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="שם הקבלן — יישמר ברשימה"
            className="field"
          />
        )}
        <input type="hidden" name="name" value={name} />
      </div>

      <SubmitButton disabled={name === ""} />
    </form>
  );
}
