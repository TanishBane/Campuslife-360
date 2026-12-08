import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import fs from "node:fs";
import path from "node:path";
import { logEvent, describeError } from "@/lib/resilience/logger";
import { withRetry } from "@/lib/resilience/retry";
import * as schema from "./schema.sqlite";

const dbUrl = process.env.DATABASE_URL ?? "file:./data/campuslife.db";

if (dbUrl.startsWith("file:")) {
  const rawPath = dbUrl.replace(/^file:/, "");
  const dir = path.dirname(path.resolve(process.cwd(), rawPath));
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export const sqliteClient = createClient({ url: dbUrl });
export const db = drizzle(sqliteClient, { schema });

let initPromise: Promise<void> | null = null;

export function ensureDbReady(): Promise<void> {
  if (!initPromise) {
    initPromise = initializeDatabase().catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}

async function initializeDatabase(): Promise<void> {
  if (dbUrl.startsWith("file:")) {
    try {
      await sqliteClient.execute("PRAGMA journal_mode = WAL");
      await sqliteClient.execute("PRAGMA busy_timeout = 5000");
      await sqliteClient.execute("PRAGMA foreign_keys = ON");
    } catch (error) {
      logEvent("warn", "db.pragma_failed", { error_name: describeError(error) });
    }
  }

  await withRetry(
    async () => {
      for (const stmt of INIT_STATEMENTS) {
        await sqliteClient.execute(stmt);
      }
    },
    {
      attempts: 3,
      baseDelayMs: 150,
      maxDelayMs: 750,
      onRetry: (error, attempt) =>
        logEvent("warn", "db.init_retry", {
          attempt,
          error_name: describeError(error),
        }),
    }
  );
}

const INIT_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS student_settings (
    id INTEGER PRIMARY KEY,
    student_name TEXT NOT NULL DEFAULT 'Aarav Mehta (Demo)',
    college_name TEXT NOT NULL DEFAULT 'NM College, Vile Parle, Mumbai',
    attendance_threshold INTEGER NOT NULL DEFAULT 75,
    campus_lat REAL NOT NULL DEFAULT 19.1032,
    campus_lng REAL NOT NULL DEFAULT 72.8369,
    campus_radius_meters INTEGER NOT NULL DEFAULT 250,
    simulate_campus_presence INTEGER NOT NULL DEFAULT 0,
    demo_day_offset INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    faculty TEXT NOT NULL DEFAULT '',
    initial_conducted INTEGER NOT NULL DEFAULT 0,
    initial_attended INTEGER NOT NULL DEFAULT 0,
    is_demo INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS timetable_slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    weekday INTEGER NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    room TEXT NOT NULL DEFAULT '',
    is_demo INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS location_signals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    within_geofence INTEGER NOT NULL,
    captured_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS attendance_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    slot_id INTEGER REFERENCES timetable_slots(id) ON DELETE SET NULL,
    session_date TEXT NOT NULL,
    status TEXT NOT NULL,
    source TEXT NOT NULL,
    reviewed_at TEXT,
    is_demo INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS attendance_audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    entry_id INTEGER NOT NULL REFERENCES attendance_entries(id) ON DELETE CASCADE,
    previous_status TEXT NOT NULL,
    new_status TEXT NOT NULL,
    changed_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS budget_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month_key TEXT NOT NULL,
    monthly_allowance_inr REAL NOT NULL,
    fixed_costs_inr REAL NOT NULL,
    savings_goal_inr REAL NOT NULL,
    is_demo INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS category_limits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    monthly_limit_inr REAL NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount_inr REAL NOT NULL,
    merchant TEXT NOT NULL,
    category TEXT NOT NULL,
    source TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    redacted_summary TEXT NOT NULL DEFAULT '',
    is_demo INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS category_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword TEXT NOT NULL,
    category TEXT NOT NULL,
    created_from_correction INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS split_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    kind TEXT NOT NULL,
    created_at TEXT NOT NULL,
    is_demo INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS split_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER NOT NULL REFERENCES split_groups(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    upi_id TEXT NOT NULL DEFAULT '',
    is_current_user INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS split_expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER NOT NULL REFERENCES split_groups(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    paid_by_member_id INTEGER NOT NULL REFERENCES split_members(id) ON DELETE CASCADE,
    amount_inr REAL NOT NULL,
    split_mode TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS split_shares (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    expense_id INTEGER NOT NULL REFERENCES split_expenses(id) ON DELETE CASCADE,
    member_id INTEGER NOT NULL REFERENCES split_members(id) ON DELETE CASCADE,
    item_label TEXT NOT NULL DEFAULT '',
    amount_inr REAL NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS split_settlements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER NOT NULL REFERENCES split_groups(id) ON DELETE CASCADE,
    from_member_id INTEGER NOT NULL REFERENCES split_members(id) ON DELETE CASCADE,
    to_member_id INTEGER NOT NULL REFERENCES split_members(id) ON DELETE CASCADE,
    amount_inr REAL NOT NULL,
    settled_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS career_profiles (
    id INTEGER PRIMARY KEY,
    headline TEXT NOT NULL DEFAULT 'B.Sc. AI & Data Analytics Student • NM College',
    skills_json TEXT NOT NULL DEFAULT '[]',
    projects_json TEXT NOT NULL DEFAULT '[]',
    resume_text TEXT NOT NULL DEFAULT '',
    share_headline INTEGER NOT NULL DEFAULT 1,
    share_skills INTEGER NOT NULL DEFAULT 1,
    share_projects INTEGER NOT NULL DEFAULT 1,
    is_demo INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS resume_analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    jd_title TEXT NOT NULL,
    ats_score INTEGER NOT NULL,
    breakdown_json TEXT NOT NULL,
    missing_keywords_json TEXT NOT NULL,
    rewrites_json TEXT NOT NULL,
    source_mode TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS mock_interviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role TEXT NOT NULL,
    qa_json TEXT NOT NULL,
    rubric_json TEXT NOT NULL,
    source_mode TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS internship_listings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    company_domain TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    location TEXT NOT NULL,
    stipend_inr INTEGER NOT NULL,
    stipend_label TEXT NOT NULL,
    requires_fee INTEGER NOT NULL DEFAULT 0,
    skills_json TEXT NOT NULL,
    description TEXT NOT NULL,
    risk_flags_json TEXT NOT NULL DEFAULT '[]',
    is_demo INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS listing_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    listing_id INTEGER NOT NULL REFERENCES internship_listings(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    reported_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS consent_records (
    domain TEXT PRIMARY KEY,
    granted INTEGER NOT NULL DEFAULT 0,
    retention_summary TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
];
