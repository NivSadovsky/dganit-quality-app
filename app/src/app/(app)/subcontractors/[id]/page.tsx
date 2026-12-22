import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { BackLink, DownloadIcon } from "@/components/ui";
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
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 p-4 pb-36">
      <BackLink href="/subcontractors">חזרה לבדיקות קבלני משנה</BackLink>
      <div>
        <h1 className="text-2xl font-bold text-brand">דו״ח בדיקת קבלן משנה</h1>
        <p className="text-sm text-slate-500">
          {inspection.subcontractor.name} · {weekdayHe(inspection.date)},{" "}
          <span className="tabular">{formatDayString(inspection.date)}</span>
        </p>
      </div>
      <a
        href={`/export/subcontractor/${inspection.id}`}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-brand ring-1 ring-brand/40 transition-colors hover:bg-brand-tint"
      >
        <DownloadIcon className="size-4" />
        הורדת הבדיקה כ-PDF
      </a>

      <GeneralDetailsCard
        inspectionId={inspection.id}
        subcontractorName={inspection.subcontractor.name}
        readOnly={inspection.status === "FINISHED"}
        details={{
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
          photos: inspection.photos
            .filter((photo) => photo.productId === p.id)
            .map((photo) => ({ id: photo.id, url: photo.url })),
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
        photos={inspection.photos
          .filter((p) => !p.productId)
          .map((p) => ({ id: p.id, url: p.url, note: p.note }))}
      />
    </div>
  );
}
