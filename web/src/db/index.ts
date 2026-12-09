import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import fs from "node:fs";
import path from "node:path";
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

let initialized = false;
let initPromise: Promise<void> | null = null;

const INIT_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS student_settings (
    id INTEGER PRIMARY KEY,
    student_name TEXT NOT NULL DEFAULT 'Tanish Sharma (Demo)',
    college_name TEXT NOT NULL DEFAULT 'NM College, Vile Parle, Mumbai',
    branch TEXT NOT NULL DEFAULT 'B.Sc. AI & Data Analytics',
    semester TEXT NOT NULL DEFAULT 'Semester VI (TY)',
    attendance_threshold INTEGER NOT NULL DEFAULT 75,
    campus_lat REAL NOT NULL DEFAULT 19.1032,
    campus_lng REAL NOT NULL DEFAULT 72.8369,
    campus_radius_meters INTEGER NOT NULL DEFAULT 250,
    simulate_campus_presence INTEGER NOT NULL DEFAULT 0,
    demo_day_offset INTEGER NOT NULL DEFAULT 0,
    notify_attendance_risk INTEGER NOT NULL DEFAULT 1,
    notify_eod_review INTEGER NOT NULL DEFAULT 1,
    notify_budget_nudges INTEGER NOT NULL DEFAULT 1,
    notify_split_reminders INTEGER NOT NULL DEFAULT 1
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
  `CREATE TABLE IF NOT EXISTS savings_goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    label TEXT NOT NULL,
    target_inr REAL NOT NULL,
    saved_inr REAL NOT NULL DEFAULT 0,
    target_date TEXT NOT NULL DEFAULT '',
    is_demo INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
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
    interests_json TEXT NOT NULL DEFAULT '[]',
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
    recruiter_name TEXT NOT NULL DEFAULT 'Campus Hiring Team',
    location TEXT NOT NULL,
    work_mode TEXT NOT NULL DEFAULT 'Hybrid',
    duration_label TEXT NOT NULL DEFAULT '3 months',
    stipend_inr INTEGER NOT NULL,
    stipend_label TEXT NOT NULL,
    requires_fee INTEGER NOT NULL DEFAULT 0,
    eligibility TEXT NOT NULL DEFAULT 'TY / SY B.Sc. AI, CS, IT or related field',
    deadline TEXT NOT NULL DEFAULT '2026-12-30',
    verification_state TEXT NOT NULL DEFAULT 'basic_checked',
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

const MIGRATION_COLUMNS: Array<[string, string, string]> = [
  ["student_settings", "branch", "TEXT NOT NULL DEFAULT 'B.Sc. AI & Data Analytics'"],
  ["student_settings", "semester", "TEXT NOT NULL DEFAULT 'Semester VI (TY)'"],
  ["student_settings", "notify_attendance_risk", "INTEGER NOT NULL DEFAULT 1"],
  ["student_settings", "notify_eod_review", "INTEGER NOT NULL DEFAULT 1"],
  ["student_settings", "notify_budget_nudges", "INTEGER NOT NULL DEFAULT 1"],
  ["student_settings", "notify_split_reminders", "INTEGER NOT NULL DEFAULT 1"],
  ["career_profiles", "interests_json", "TEXT NOT NULL DEFAULT '[]'"],
  ["internship_listings", "recruiter_name", "TEXT NOT NULL DEFAULT 'Campus Hiring Team'"],
  ["internship_listings", "work_mode", "TEXT NOT NULL DEFAULT 'Hybrid'"],
  ["internship_listings", "duration_label", "TEXT NOT NULL DEFAULT '3 months'"],
  ["internship_listings", "eligibility", "TEXT NOT NULL DEFAULT 'TY / SY B.Sc. AI, CS, IT or related field'"],
  ["internship_listings", "deadline", "TEXT NOT NULL DEFAULT '2026-12-30'"],
  ["internship_listings", "verification_state", "TEXT NOT NULL DEFAULT 'basic_checked'"],
];

async function ensureColumns(): Promise<void> {
  const tableColumns = new Map<string, Set<string>>();
  for (const [table, column, definition] of MIGRATION_COLUMNS) {
    let cols = tableColumns.get(table);
    if (!cols) {
      const info = await sqliteClient.execute(`PRAGMA table_info(${table});`);
      cols = new Set(info.rows.map((r) => String(r.name)));
      tableColumns.set(table, cols);
    }
    if (!cols.has(column)) {
      await sqliteClient.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
      cols.add(column);
    }
  }
}

export async function ensureDbReady(): Promise<void> {
  if (initialized) return;
  if (!initPromise) {
    initPromise = (async () => {
      await sqliteClient.execute("PRAGMA foreign_keys = ON;");
      for (const stmt of INIT_STATEMENTS) {
        await sqliteClient.execute(stmt);
      }
      await ensureColumns();
      initialized = true;
    })().finally(() => {
      initPromise = null;
    });
  }
  await initPromise;
}
