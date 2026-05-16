

import { Pool } from "pg";
import { Log } from "../../../logging_middleware/index";
import { ENV } from "./index";

export const pool = new Pool({
  host: ENV.DB_HOST,
  port: ENV.DB_PORT,
  database: ENV.DB_NAME,
  user: ENV.DB_USER,
  password: ENV.DB_PASSWORD,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

pool.on("error", async (err) => {
  await Log("backend", "fatal", "db", `Unexpected PostgreSQL pool error: ${err.message}`);
});


export const INIT_SQL = `
  -- Notification type enum
  DO $$ BEGIN
    CREATE TYPE notification_type AS ENUM ('Event', 'Result', 'Placement');
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$;

  -- Students table
  CREATE TABLE IF NOT EXISTS students (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    email       VARCHAR(255) NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
  );

  -- Notifications table
  CREATE TABLE IF NOT EXISTS notifications (
    id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id        INTEGER       NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    notification_type notification_type NOT NULL,
    title             VARCHAR(512)  NOT NULL,
    message           TEXT          NOT NULL,
    is_read           BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    read_at           TIMESTAMPTZ
  );

  -- Composite index: most common query pattern — unread notifications per student, ordered by time
  CREATE INDEX IF NOT EXISTS idx_notifications_student_unread_created
    ON notifications (student_id, is_read, created_at DESC);

  -- Index for type-based filtering (Stage 3 placement query)
  CREATE INDEX IF NOT EXISTS idx_notifications_type_created
    ON notifications (notification_type, created_at DESC);
`;

export async function initDb(): Promise<void> {
  try {
    await Log("backend", "info", "db", "Initialising database schema.");
    await pool.query(INIT_SQL);
    await Log("backend", "info", "db", "Database schema initialised successfully.");
  } catch (err: any) {
    await Log("backend", "fatal", "db", `Database schema initialisation failed: ${err.message}`);
    throw err;
  }
}
