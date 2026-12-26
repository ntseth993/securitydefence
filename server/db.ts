import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../shared/schema.js";

const { Pool } = pg;

const rawUrl = process.env.DATABASE_URL?.trim() || "";
const hasValidUrl = (() => {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "postgres:" || parsed.protocol === "postgresql:";
  } catch {
    return false;
  }
})();

export let isDbConfigured = hasValidUrl;
export let pool: pg.Pool | null = hasValidUrl
  ? new Pool({ connectionString: rawUrl, connectionTimeoutMillis: 2500 })
  : null;
export let db: ReturnType<typeof drizzle<typeof schema>> | null = pool
  ? drizzle(pool, { schema })
  : null;

if (pool) {
  pool.on("error", (err) => {
    console.warn("[DB] Pool background error:", err.message);
  });
}

export async function initDb(): Promise<boolean> {
  if (!pool) {
    console.warn("[DB] DATABASE_URL not configured — using in-memory store.");
    return false;
  }
  try {
    const client = await pool.connect();
    await client.query("SELECT 1");
    client.release();
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[DB] Database unreachable (${message}) — falling back to in-memory store.`);
    try {
      await pool.end();
    } catch {
      // ignore cleanup errors
    }
    pool = null;
    db = null;
    isDbConfigured = false;
    return false;
  }
}
