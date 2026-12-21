-- CreateTable
CREATE TABLE "ProductionMachine" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "lastWorkerName" TEXT,
    "lastInactive" BOOLEAN NOT NULL DEFAULT false,
    "retired" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ProductionMachine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FabricType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FabricType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductionDay" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductionDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductionRound" (
    "id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dayId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,

    CONSTRAINT "ProductionRound_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductionCheck" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "machineId" TEXT NOT NULL,
    "workerName" TEXT,
    "inactive" BOOLEAN NOT NULL DEFAULT false,
    "fabricType" TEXT,
    "checkedAt" TIMESTAMP(3),
    "edges" TEXT,
    "edgesNote" TEXT,
    "welding" TEXT,
    "weldingNote" TEXT,
    "holes" TEXT,
    "holesNote" TEXT,
    "length" TEXT,
    "width" TEXT,
    "thickness" TEXT,

    CONSTRAINT "ProductionCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subcontractor" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Subcontractor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubcontractorInspection" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "subcontractorId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,

    CONSTRAINT "SubcontractorInspection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubcontractorProduct" (
    "id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "length" TEXT,
    "width" TEXT,
    "thickness" TEXT,
    "visual" TEXT,
    "visualNote" TEXT,
    "inspectionId" TEXT NOT NULL,

    CONSTRAINT "SubcontractorProduct_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductionMachine_name_key" ON "ProductionMachine"("name");

-- CreateIndex
CREATE UNIQUE INDEX "FabricType_name_key" ON "FabricType"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ProductionDay_date_key" ON "ProductionDay"("date");

-- CreateIndex
CREATE UNIQUE INDEX "ProductionRound_dayId_number_key" ON "ProductionRound"("dayId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "ProductionCheck_roundId_machineId_key" ON "ProductionCheck"("roundId", "machineId");

-- CreateIndex
CREATE UNIQUE INDEX "Subcontractor_name_key" ON "Subcontractor"("name");

-- CreateIndex
CREATE UNIQUE INDEX "SubcontractorProduct_inspectionId_position_key" ON "SubcontractorProduct"("inspectionId", "position");

-- AddForeignKey
ALTER TABLE "ProductionRound" ADD CONSTRAINT "ProductionRound_dayId_fkey" FOREIGN KEY ("dayId") REFERENCES "ProductionDay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductionRound" ADD CONSTRAINT "ProductionRound_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductionCheck" ADD CONSTRAINT "ProductionCheck_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "ProductionRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductionCheck" ADD CONSTRAINT "ProductionCheck_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "ProductionMachine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubcontractorInspection" ADD CONSTRAINT "SubcontractorInspection_subcontractorId_fkey" FOREIGN KEY ("subcontractorId") REFERENCES "Subcontractor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubcontractorInspection" ADD CONSTRAINT "SubcontractorInspection_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubcontractorProduct" ADD CONSTRAINT "SubcontractorProduct_inspectionId_fkey" FOREIGN KEY ("inspectionId") REFERENCES "SubcontractorInspection"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Seed data taken from the production QC sheet (דוח אייכות ייצור.xlsx) and the subcontractor list.
INSERT INTO "ProductionMachine" ("id", "name", "order") VALUES
  (gen_random_uuid()::text, 'US01', 1),
  (gen_random_uuid()::text, 'US02', 2),
  (gen_random_uuid()::text, 'US03', 3),
  (gen_random_uuid()::text, 'US04', 4),
  (gen_random_uuid()::text, 'US05', 5),
  (gen_random_uuid()::text, 'US06', 6),
  (gen_random_uuid()::text, 'US07', 7),
  (gen_random_uuid()::text, 'US08', 8),
  (gen_random_uuid()::text, 'US09', 9),
  (gen_random_uuid()::text, 'US10', 10),
  (gen_random_uuid()::text, 'US11', 11),
  (gen_random_uuid()::text, 'US12', 12);

INSERT INTO "FabricType" ("id", "name", "order") VALUES
  (gen_random_uuid()::text, 'סנו 6', 1),
  (gen_random_uuid()::text, 'סנו 4', 2),
  (gen_random_uuid()::text, 'סנו שבת', 3),
  (gen_random_uuid()::text, 'שרוול זהב', 4),
  (gen_random_uuid()::text, 'שרוול כסף', 5),
  (gen_random_uuid()::text, 'שרוול תעלות זהב', 6),
  (gen_random_uuid()::text, 'שרוול תעלות', 7),
  (gen_random_uuid()::text, 'שרוול שבת', 8),
  (gen_random_uuid()::text, 'שרוול פנינה', 9),
  (gen_random_uuid()::text, 'שרוול טאצ'' 6', 10),
  (gen_random_uuid()::text, 'קוקה שחור', 11),
  (gen_random_uuid()::text, 'קוקה לבן', 12),
  (gen_random_uuid()::text, 'אנטי שופרסל שחור', 13);

INSERT INTO "Subcontractor" ("id", "name", "order") VALUES
  (gen_random_uuid()::text, 'מלכי', 1),
  (gen_random_uuid()::text, 'כלא השרון', 2),
  (gen_random_uuid()::text, 'פינטו', 3);
