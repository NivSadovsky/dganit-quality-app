-- AlterTable
ALTER TABLE "SubcontractorInspection" ADD COLUMN     "generalText" TEXT,
ADD COLUMN     "inspectorName" TEXT,
ADD COLUMN     "itemCode" TEXT,
ADD COLUMN     "productDescription" TEXT,
ADD COLUMN     "remarks" TEXT;

-- AlterTable
ALTER TABLE "SubcontractorProduct" ADD COLUMN     "dimensionsStatus" TEXT;

-- CreateTable
CREATE TABLE "SubcontractorPhoto" (
    "id" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "inspectionId" TEXT NOT NULL,

    CONSTRAINT "SubcontractorPhoto_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SubcontractorPhoto" ADD CONSTRAINT "SubcontractorPhoto_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "SubcontractorInspection"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Existing inspections: the inspector name starts as whoever opened them.
UPDATE "SubcontractorInspection" AS s
SET "inspectorName" = u."name"
FROM "User" AS u
WHERE u."id" = s."createdById" AND s."inspectorName" IS NULL;
