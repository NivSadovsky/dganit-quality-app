import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { israelDateString } from "@/lib/israelTime";
import { NewInspectionForm } from "./NewInspectionForm";

export default async function NewSubcontractorInspectionPage() {
  await requireUser();
  const subcontractors = await db.subcontractor.findMany({ orderBy: { order: "asc" } });

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <Link href="/subcontractors" className="text-sm text-brand underline">
        חזרה לבדיקות קבלני משנה
      </Link>
      <h1 className="text-xl font-bold text-brand">בדיקה חדשה</h1>
      <NewInspectionForm today={israelDateString()} subcontractors={subcontractors.map((s) => s.name)} />
    </div>
  );
}
