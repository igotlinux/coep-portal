import "dotenv/config";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "../lib/server/db.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const sql = await fs.readFile(path.join(here, "..", "lib", "server", "schema.sql"), "utf8");

try {
  await pool.query(sql);
  console.log("Schema applied to", process.env.DATABASE_URL?.replace(/:[^:@/]+@/, ":****@"));
} catch (err) {
  console.error("Migration failed:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
