-- AlterTable
ALTER TABLE "PurchaseOrder" ADD COLUMN "supplierContactStatus" TEXT,
ADD COLUMN "supplierContactUpdatedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Inspection" ADD COLUMN "supplierContactNeeded" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "supplierContactManual" BOOLEAN NOT NULL DEFAULT false;
