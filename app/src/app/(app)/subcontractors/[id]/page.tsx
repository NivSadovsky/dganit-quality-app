import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDayString, weekdayHe } from "@/lib/israelTime";
import { InspectionProducts } from "./InspectionProducts";
import { GeneralDetailsCard, PhotosCard, RemarksCard } from "./InspectionExtras";

export default async function SubcontractorInspectionPage({
  params,
}: PageProps<"/subcontractors/[id]">) {
  const { id } = await params;
  await requireUser();

  const inspection = await db.subcontractorInspection.findUnique({
    where: { id },
    include: {
      subcontractor: true,
      products: { orderBy: { position: "asc" } },
      photos: { orderBy: { order: "asc" } },
    },
  });
  if (!inspection) notFound();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4 pb-28">
      <Link href="/subcontractors" className="text-sm text-brand underline">
        חזרה לבדיקות קבלני משנה
      </Link>
      <div>
        <h1 className="text-xl font-bold text-brand">דו״ח בדיקת קבלן משנה</h1>
        <p className="text-sm text-zinc-500">
          {inspection.subcontractor.name} · {weekdayHe(inspection.date)}, {formatDayString(inspection.date)}
        </p>
      </div>

      <a
        href={`/export/subcontractor/${inspection.id}`}
        className="block rounded-xl bg-white px-4 py-3 text-center text-sm font-semibold text-brand ring-1 ring-brand"
      >
        הורדת הבדיקה כ-PDF
      </a>

      <GeneralDetailsCard
        inspectionId={inspection.id}
        readOnly={inspection.status === "FINISHED"}
        details={{
          productDescription: inspection.productDescription,
          itemCode: inspection.itemCode,
          inspectorName: inspection.inspectorName,
          generalText: inspection.generalText,
          remarks: inspection.remarks,
        }}
      />

      <InspectionProducts
        inspectionId={inspection.id}
        finished={inspection.status === "FINISHED"}
        products={inspection.products.map((p) => ({
          id: p.id,
          name: p.name,
          length: p.length,
          width: p.width,
          thickness: p.thickness,
          dimensionsStatus: p.dimensionsStatus as "OK" | "NOT_OK" | null,
          visual: p.visual as "OK" | "ISSUE" | null,
          visualNote: p.visualNote,
        }))}
      />

      <RemarksCard
        inspectionId={inspection.id}
        readOnly={inspection.status === "FINISHED"}
        remarks={inspection.remarks}
      />
      <PhotosCard
        inspectionId={inspection.id}
        readOnly={inspection.status === "FINISHED"}
        photos={inspection.photos.map((p) => ({ id: p.id, url: p.url, note: p.note }))}
      />
    </div>
  );
}
