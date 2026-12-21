-- US13 appeared in the early daily sheets and may return to service. Keep it
-- in the list but marked inactive, so rounds start with it switched off until
-- it is actually running again.
INSERT INTO "ProductionMachine" ("id", "name", "order", "lastInactive")
VALUES (gen_random_uuid()::text, 'US13', 13, true)
ON CONFLICT ("name") DO NOTHING;
