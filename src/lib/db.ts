import "server-only";
import { PGlite } from "@electric-sql/pglite";
import { Pool, type PoolClient } from "pg";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { hashPassword } from "./password";

type Row = Record<string, unknown>;
type Result<T> = { rows: T[] };
export type Query = <T = Row>(
  sql: string,
  params?: unknown[],
) => Promise<Result<T>>;
type Database = {
  query: Query;
  transaction: <T>(fn: (query: Query) => Promise<T>) => Promise<T>;
};

const schema = `
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 role TEXT NOT NULL CHECK (role IN ('super_admin','manager','receptionist','sales','medical')),
 active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS patients (
 id TEXT PRIMARY KEY, full_name TEXT NOT NULL, phone TEXT NOT NULL, city TEXT NOT NULL,
 country TEXT NOT NULL, preferred_contact TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS leads (
 id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
 service TEXT NOT NULL, inquiry_type TEXT NOT NULL, preferred_date DATE, preferred_time TEXT,
 message TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT 'website',
 stage TEXT NOT NULL DEFAULT 'new' CHECK (stage IN ('new','contact_pending','contacted','scheduled','completed','decision','converted','not_converted')),
 priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high')),
 assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL, internal_notes TEXT NOT NULL DEFAULT '',
 last_contact_at TIMESTAMPTZ, next_followup DATE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS appointments (
 id TEXT PRIMARY KEY, patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
 lead_id TEXT REFERENCES leads(id) ON DELETE SET NULL, provider_id TEXT NOT NULL REFERENCES users(id),
 appointment_date DATE NOT NULL, appointment_time TEXT NOT NULL, type TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','completed','rescheduled','cancelled','no_show')),
 notes TEXT NOT NULL DEFAULT '', reminder_status TEXT NOT NULL DEFAULT 'not_sent',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS appointments_active_slot ON appointments (provider_id, appointment_date, appointment_time)
 WHERE status IN ('pending','confirmed','rescheduled');
CREATE TABLE IF NOT EXISTS followups (
 id TEXT PRIMARY KEY, patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
 lead_id TEXT REFERENCES leads(id) ON DELETE SET NULL, assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 due_date DATE NOT NULL, due_time TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','cancelled')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), completed_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS lead_activities (
 id TEXT PRIMARY KEY, lead_id TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
 actor_id TEXT REFERENCES users(id) ON DELETE SET NULL, type TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS consultations (
 id TEXT PRIMARY KEY, patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
 practitioner_id TEXT NOT NULL REFERENCES users(id), consultation_date DATE NOT NULL,
 assessment TEXT NOT NULL DEFAULT '', physician_notes TEXT NOT NULL DEFAULT '',
 next_steps TEXT NOT NULL DEFAULT '', followup_recommendations TEXT NOT NULL DEFAULT '',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS consent_records (
 id TEXT PRIMARY KEY, patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
 purpose TEXT NOT NULL, statement TEXT NOT NULL, recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS gallery_items (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, caption TEXT NOT NULL DEFAULT '',
 before_file TEXT NOT NULL, after_file TEXT NOT NULL, consent_reference TEXT NOT NULL,
 consented_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), published BOOLEAN NOT NULL DEFAULT FALSE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS testimonials (
 id TEXT PRIMARY KEY, quote TEXT NOT NULL, attribution TEXT NOT NULL DEFAULT 'مراجع',
 consent_reference TEXT NOT NULL, published BOOLEAN NOT NULL DEFAULT FALSE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS website_content (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS activity_logs (
 id TEXT PRIMARY KEY, actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 action TEXT NOT NULL, target_type TEXT NOT NULL, target_id TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS notification_outbox (
 id TEXT PRIMARY KEY, inquiry_reference TEXT NOT NULL, status TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, reset_at TIMESTAMPTZ NOT NULL);
CREATE INDEX IF NOT EXISTS leads_created_idx ON leads(created_at DESC);
CREATE INDEX IF NOT EXISTS leads_patient_idx ON leads(patient_id);
CREATE INDEX IF NOT EXISTS followups_due_idx ON followups(due_date, status);
CREATE INDEX IF NOT EXISTS appointments_date_idx ON appointments(appointment_date);
`;

async function initialize(): Promise<Database> {
  let execute: Query;
  let transaction: Database["transaction"];
  let executeSchema: () => Promise<unknown>;
  if (process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === "production") {
      const connection = new URL(process.env.DATABASE_URL);
      const mode = connection.searchParams.get("sslmode");
      const ssl = connection.searchParams.get("ssl");
      if (
        !["postgres:", "postgresql:"].includes(connection.protocol) ||
        (mode && !["verify-full", "require"].includes(mode)) ||
        (ssl && ssl !== "true") ||
        connection.searchParams.get("uselibpqcompat") === "true"
      )
        throw new Error(
          "Production PostgreSQL requires verified TLS settings.",
        );
    }
    if (
      process.env.NODE_ENV === "production" &&
      (process.env.PG_SSL === "disable" ||
        process.env.PG_SSL_REJECT_UNAUTHORIZED === "false")
    )
      throw new Error(
        "Production PostgreSQL requires TLS with certificate verification.",
      );
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      ssl:
        process.env.PG_SSL === "disable"
          ? false
          : {
              rejectUnauthorized:
                process.env.PG_SSL_REJECT_UNAUTHORIZED !== "false",
            },
    });
    execute = async <T>(sql: string, params: unknown[] = []) => ({
      rows: (await pool.query(sql, params)).rows as T[],
    });
    executeSchema = () => pool.query(schema);
    transaction = async <T>(fn: (query: Query) => Promise<T>) => {
      const client: PoolClient = await pool.connect();
      const q: Query = async <R>(sql: string, params: unknown[] = []) => ({
        rows: (await client.query(sql, params)).rows as R[],
      });
      try {
        await client.query("BEGIN");
        const value = await fn(q);
        await client.query("COMMIT");
        return value;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    };
  } else {
    if (process.env.NODE_ENV === "production")
      throw new Error("DATABASE_URL is required in production.");
    const folder =
      process.env.PGLITE_DIR || path.join(process.cwd(), ".data", "postgres");
    await mkdir(path.dirname(folder), { recursive: true });
    const client = new PGlite(folder);
    await client.waitReady;
    execute = async <T>(sql: string, params: unknown[] = []) => ({
      rows: (await client.query(sql, params)).rows as T[],
    });
    executeSchema = () => client.exec(schema);
    transaction = async <T>(fn: (query: Query) => Promise<T>) =>
      client.transaction(async (tx) => {
        const q: Query = async <R>(sql: string, params: unknown[] = []) => ({
          rows: (await tx.query(sql, params)).rows as R[],
        });
        return fn(q);
      });
  }
  await executeSchema();
  // Bootstrap is intentionally opt-in and happens only while the users table is empty.
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 12)
      throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
    const existing = await execute<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM users",
    );
    if (Number(existing.rows[0].count) === 0) {
      await execute(
        "INSERT INTO users (id,name,email,password_hash,role) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",
        [
          randomUUID(),
          process.env.ADMIN_NAME || "مدير النظام",
          email,
          await hashPassword(password),
          "super_admin",
        ],
      );
    }
  }
  return { query: execute, transaction };
}

declare global {
  var __nationalDatabase: Promise<Database> | undefined;
}
export function database() {
  if (!globalThis.__nationalDatabase)
    globalThis.__nationalDatabase = initialize().catch((error) => {
      globalThis.__nationalDatabase = undefined;
      throw error;
    });
  return globalThis.__nationalDatabase;
}
export async function query<T = Row>(sql: string, params: unknown[] = []) {
  return (await database()).query<T>(sql, params);
}
export async function transaction<T>(fn: (query: Query) => Promise<T>) {
  return (await database()).transaction(fn);
}
