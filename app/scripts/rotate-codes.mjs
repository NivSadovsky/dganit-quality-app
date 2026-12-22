// Give every user a new random 9-digit login code and print the new codes once.
// Run inside the deployed service (see secure-reset.sh); nothing is saved to disk.
import { randomInt } from "node:crypto";
import pg from "pg";

if (!process.argv.includes("--yes")) {
  console.error("This replaces every login code. Run again with --yes.");
  process.exit(1);
}

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query("BEGIN");
  const { rows } = await db.query('SELECT id, name, role, code FROM "User" ORDER BY role, name');
  const taken = new Set(rows.map((r) => r.code));
  const changed = [];
  for (const user of rows) {
    let code;
    do code = String(randomInt(100_000_000, 1_000_000_000));
    while (taken.has(code));
    taken.add(code);
    await db.query('UPDATE "User" SET code = $1 WHERE id = $2', [code, user.id]);
    changed.push({ ...user, code });
  }
  await db.query("COMMIT");
  console.log("\nNew login codes (write them down now):\n");
  for (const u of changed) console.log(`  ${u.name} (${u.role}): ${u.code}`);
  console.log("");
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  await db.end();
}
