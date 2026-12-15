import pg from "pg";

const { Pool, types } = pg;

// Keep the JSON shapes the frontend already expects:
// DATE -> "YYYY-MM-DD", TIMESTAMPTZ -> ISO string, NUMERIC / BIGINT -> number.
types.setTypeParser(1082, (v) => v);
types.setTypeParser(1184, (v) => (v === null ? null : new Date(v).toISOString()));
types.setTypeParser(1114, (v) => (v === null ? null : new Date(`${v}Z`).toISOString()));
types.setTypeParser(1700, (v) => (v === null ? null : Number(v)));
types.setTypeParser(20, (v) => (v === null ? null : Number(v)));

function getPool() {
  if (globalThis.__coepPgPool) return globalThis.__coepPgPool;
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env, e.g. postgres://user:pass@host:5432/coepportal"
    );
  }
  const needsSsl = process.env.PGSSL === "true" || /sslmode=require/.test(process.env.DATABASE_URL);
  const p = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.PG_POOL_MAX || 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  });
  p.on("error", (err) => console.error("[db] idle client error:", err.message));
  globalThis.__coepPgPool = p;
  return p;
}

export const pool = {
  query: (text, params) => getPool().query(text, params),
  end: () => (globalThis.__coepPgPool ? globalThis.__coepPgPool.end() : Promise.resolve()),
};

export const query = (text, params) => getPool().query(text, params);

export async function closePool() {
  await pool.end();
}
