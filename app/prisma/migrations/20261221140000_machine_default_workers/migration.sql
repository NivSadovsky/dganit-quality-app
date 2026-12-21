-- Starting defaults for each machine, taken from the latest daily sheet in
-- Dganit's Excel (15.11.2026): the worker who ran it, or inactive when the
-- sheet had no worker. From here on the app keeps these up to date itself
-- (every change to a worker / inactive switch becomes the next default).
--
-- Only machines nobody has touched yet are seeded, so nothing already
-- entered in the app is overwritten.
UPDATE "ProductionMachine" AS m
SET "lastWorkerName" = v.worker, "lastInactive" = v.inactive
FROM (VALUES
  ('US01', 'ג''ולי',    false),
  ('US02', 'ג''ולי',    false),
  ('US03', NULL::text,  true),
  ('US04', NULL::text,  true),
  ('US05', NULL::text,  true),
  ('US06', 'ממלה',      false),
  ('US07', 'ממלה',      false),
  ('US08', 'אירה',      false),
  ('US09', 'ממלה',      false),
  ('US10', 'אירה',      false),
  ('US11', 'ולנטינה',   false),
  ('US12', 'ולנטינה',   false)
) AS v(name, worker, inactive)
WHERE m."name" = v.name AND m."lastWorkerName" IS NULL AND m."lastInactive" = false;

-- A round opened today before these defaults existed has blank rows. Fill
-- only the ones nobody has touched (no worker, no check entered, still
-- active), and only for today (Israel date).
UPDATE "ProductionCheck" AS c
SET "workerName" = m."lastWorkerName", "inactive" = m."lastInactive"
FROM "ProductionMachine" AS m, "ProductionRound" AS r, "ProductionDay" AS d
WHERE c."machineId" = m."id"
  AND c."roundId" = r."id"
  AND r."dayId" = d."id"
  AND d."date" = to_char(now() AT TIME ZONE 'Asia/Jerusalem', 'YYYY-MM-DD')
  AND c."workerName" IS NULL
  AND c."checkedAt" IS NULL
  AND c."inactive" = false
  AND (m."lastWorkerName" IS NOT NULL OR m."lastInactive" = true);
