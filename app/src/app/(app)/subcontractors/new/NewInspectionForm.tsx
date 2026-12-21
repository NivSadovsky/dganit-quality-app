"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { startSubcontractorInspection } from "../actions";

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="w-full rounded-xl bg-brand px-5 py-3.5 text-lg font-bold text-white disabled:opacity-50"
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
      className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200"
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-zinc-500">תאריך הבדיקה</span>
        <input
          type="date"
          name="date"
          defaultValue={today}
          required
          className="rounded-lg border border-zinc-300 px-3 py-2"
        />
      </label>

      <div className="flex flex-col gap-2 text-sm">
        <span className="text-zinc-500">קבלן</span>
        <div className="flex flex-wrap gap-2">
          {subcontractors.map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => setSelected(s)}
              className={`rounded-lg px-4 py-2 font-medium ${
                selected === s ? "bg-brand text-white" : "bg-zinc-100 text-zinc-700"
              }`}
            >
              {s}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelected(ADD_NEW)}
            className={`rounded-lg px-4 py-2 font-medium ${
              adding ? "bg-brand text-white" : "bg-zinc-100 text-brand"
            }`}
          >
            ➕ קבלן חדש
          </button>
        </div>
        {adding && (
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="שם הקבלן — יישמר ברשימה"
            className="rounded-lg border border-zinc-300 px-3 py-2"
          />
        )}
        <input type="hidden" name="name" value={name} />
      </div>

      <SubmitButton disabled={name === ""} />
    </form>
  );
}
