import { db } from "@/lib/db";
import { BackLink } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { israelDateString } from "@/lib/israelTime";
import { NewInspectionForm } from "./NewInspectionForm";

export default async function NewSubcontractorInspectionPage() {
  await requireUser();
  const subcontractors = await db.subcontractor.findMany({ orderBy: { order: "asc" } });

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4">
      <BackLink href="/subcontractors">חזרה לבדיקות קבלני משנה</BackLink>
      <h1 className="text-2xl font-bold text-brand">בדיקה חדשה</h1>
      <NewInspectionForm today={israelDateString()} subcontractors={subcontractors.map((s) => s.name)} />
    </div>
  );
}
