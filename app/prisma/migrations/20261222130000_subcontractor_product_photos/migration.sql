-- A photo may belong to one product of a subcontractor inspection.
ALTER TABLE "SubcontractorPhoto" ADD COLUMN "productId" TEXT;

CREATE INDEX "SubcontractorPhoto_productId_idx" ON "SubcontractorPhoto"("productId");

ALTER TABLE "SubcontractorPhoto" ADD CONSTRAINT "SubcontractorPhoto_productId_fkey" FOREIGN KEY ("productId") REFERENCES "SubcontractorProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;
