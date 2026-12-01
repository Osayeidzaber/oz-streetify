// Usage: node --env-file=.env.local scripts/run-sql.mjs supabase/schema.sql
import fs from "node:fs";
import pg from "pg";

const file = process.argv[2];
if (!file || !process.env.SUPABASE_DB_URL) { console.error("usage: run-sql.mjs <file.sql> (needs SUPABASE_DB_URL)"); process.exit(1); }
const client = new pg.Client({ connectionString: process.env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(fs.readFileSync(file, "utf8"));
  console.log(`✓ ran ${file}`);
} catch (e) {
  console.error(`✗ ${e.message}${e.position ? ` (at char ${e.position})` : ""}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
