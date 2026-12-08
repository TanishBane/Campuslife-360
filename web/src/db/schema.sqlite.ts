import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

// ============================================================================
// DOMAIN A: Academic, Timetable & Location Proximity (Isolated from Finance/Career)
// ============================================================================

export const studentSettings = sqliteTable("student_settings", {
  id: integer("id").primaryKey(),
  studentName: text("student_name").notNull().default("Tanish Sharma (Demo)"),
  collegeName: text("college_name").notNull().default("NM College, Vile Parle, Mumbai"),
  branch: text("branch").notNull().default("B.Sc. AI & Data Analytics"),
  semester: text("semester").notNull().default("Semester VI (TY)"),
  attendanceThreshold: integer("attendance_threshold").notNull().default(75),
  campusLat: real("campus_lat").notNull().default(19.1032),
  campusLng: real("campus_lng").notNull().default(72.8369),
  campusRadiusMeters: integer("campus_radius_meters").notNull().default(250),
  simulateCampusPresence: integer("simulate_campus_presence", { mode: "boolean" })
    .notNull()
    .default(false),
  demoDayOffset: integer("demo_day_offset").notNull().default(0),
  notifyAttendanceRisk: integer("notify_attendance_risk", { mode: "boolean" })
    .notNull()
    .default(true),
  notifyEodReview: integer("notify_eod_review", { mode: "boolean" }).notNull().default(true),
  notifyBudgetNudges: integer("notify_budget_nudges", { mode: "boolean" })
    .notNull()
    .default(true),
  notifySplitReminders: integer("notify_split_reminders", { mode: "boolean" })
    .notNull()
    .default(true),
});

export const subjects = sqliteTable("subjects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull(),
  name: text("name").notNull(),
  faculty: text("faculty").notNull().default(""),
  initialConducted: integer("initial_conducted").notNull().default(0),
  initialAttended: integer("initial_attended").notNull().default(0),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(true),
});

export const timetableSlots = sqliteTable("timetable_slots", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  subjectId: integer("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "cascade" }),
  weekday: integer("weekday").notNull(), // 1=Mon ... 6=Sat
  startTime: text("start_time").notNull(), // "09:00"
  endTime: text("end_time").notNull(), // "10:00"
  room: text("room").notNull().default(""),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(true),
});

// Stores ONLY boolean campus proximity + short 24h TTL (never raw lat/lng history)
export const locationSignals = sqliteTable("location_signals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  withinGeofence: integer("within_geofence", { mode: "boolean" }).notNull(),
  capturedAt: text("captured_at").notNull(),
  expiresAt: text("expires_at").notNull(),
});

export const attendanceEntries = sqliteTable("attendance_entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  subjectId: integer("subject_id")
    .notNull()
    .references(() => subjects.id, { onDelete: "cascade" }),
  slotId: integer("slot_id").references(() => timetableSlots.id, { onDelete: "set null" }),
  sessionDate: text("session_date").notNull(), // YYYY-MM-DD
  status: text("status", {
    enum: ["suggested", "present", "absent", "cancelled"],
  }).notNull(),
  source: text("source", {
    enum: ["geofence", "manual", "demo"],
  }).notNull(),
  reviewedAt: text("reviewed_at"),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(true),
});

export const attendanceAuditLog = sqliteTable("attendance_audit_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  entryId: integer("entry_id")
    .notNull()
    .references(() => attendanceEntries.id, { onDelete: "cascade" }),
  previousStatus: text("previous_status").notNull(),
  newStatus: text("new_status").notNull(),
  changedAt: text("changed_at").notNull(),
});

// ============================================================================
// DOMAIN B: Personal Finance & Campus Split (Isolated from Attendance/Career)
// ============================================================================

export const budgetProfiles = sqliteTable("budget_profiles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  monthKey: text("month_key").notNull(), // YYYY-MM
  monthlyAllowanceInr: real("monthly_allowance_inr").notNull(),
  fixedCostsInr: real("fixed_costs_inr").notNull(),
  savingsGoalInr: real("savings_goal_inr").notNull(),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(true),
});

export const categoryLimits = sqliteTable("category_limits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  category: text("category").notNull(),
  monthlyLimitInr: real("monthly_limit_inr").notNull(),
});

export const expenses = sqliteTable("expenses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  amountInr: real("amount_inr").notNull(),
  merchant: text("merchant").notNull(),
  category: text("category").notNull(),
  source: text("source", { enum: ["manual", "csv", "sms", "demo"] }).notNull(),
  occurredAt: text("occurred_at").notNull(),
  // Account numbers and balances are redacted before storage; only parsed note kept
  redactedSummary: text("redacted_summary").notNull().default(""),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(true),
});

export const categoryRules = sqliteTable("category_rules", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  keyword: text("keyword").notNull(),
  category: text("category").notNull(),
  createdFromCorrection: integer("created_from_correction", { mode: "boolean" })
    .notNull()
    .default(false),
});

export const savingsGoals = sqliteTable("savings_goals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  label: text("label").notNull(),
  targetInr: real("target_inr").notNull(),
  savedInr: real("saved_inr").notNull().default(0),
  targetDate: text("target_date").notNull().default(""),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});

export const splitGroups = sqliteTable("split_groups", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["outing", "pg", "fest"] }).notNull(),
  createdAt: text("created_at").notNull(),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(true),
});

export const splitMembers = sqliteTable("split_members", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  groupId: integer("group_id")
    .notNull()
    .references(() => splitGroups.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  upiId: text("upi_id").notNull().default(""),
  isCurrentUser: integer("is_current_user", { mode: "boolean" }).notNull().default(false),
});

export const splitExpenses = sqliteTable("split_expenses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  groupId: integer("group_id")
    .notNull()
    .references(() => splitGroups.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  paidByMemberId: integer("paid_by_member_id")
    .notNull()
    .references(() => splitMembers.id, { onDelete: "cascade" }),
  amountInr: real("amount_inr").notNull(),
  splitMode: text("split_mode", { enum: ["equal", "itemized"] }).notNull(),
  createdAt: text("created_at").notNull(),
});

export const splitShares = sqliteTable("split_shares", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  expenseId: integer("expense_id")
    .notNull()
    .references(() => splitExpenses.id, { onDelete: "cascade" }),
  memberId: integer("member_id")
    .notNull()
    .references(() => splitMembers.id, { onDelete: "cascade" }),
  itemLabel: text("item_label").notNull().default(""),
  amountInr: real("amount_inr").notNull(),
});

export const splitSettlements = sqliteTable("split_settlements", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  groupId: integer("group_id")
    .notNull()
    .references(() => splitGroups.id, { onDelete: "cascade" }),
  fromMemberId: integer("from_member_id")
    .notNull()
    .references(() => splitMembers.id, { onDelete: "cascade" }),
  toMemberId: integer("to_member_id")
    .notNull()
    .references(() => splitMembers.id, { onDelete: "cascade" }),
  amountInr: real("amount_inr").notNull(),
  settledAt: text("settled_at").notNull(),
});

// ============================================================================
// DOMAIN C: Career Profile & Verified InternHub (Recruiter-visible subset only)
// ============================================================================

export const careerProfiles = sqliteTable("career_profiles", {
  id: integer("id").primaryKey(),
  headline: text("headline").notNull().default("B.Sc. AI & Data Analytics Student • NM College"),
  skillsJson: text("skills_json").notNull().default("[]"),
  interestsJson: text("interests_json").notNull().default("[]"),
  projectsJson: text("projects_json").notNull().default("[]"),
  resumeText: text("resume_text").notNull().default(""),
  shareHeadline: integer("share_headline", { mode: "boolean" }).notNull().default(true),
  shareSkills: integer("share_skills", { mode: "boolean" }).notNull().default(true),
  shareProjects: integer("share_projects", { mode: "boolean" }).notNull().default(true),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(true),
});

export const resumeAnalyses = sqliteTable("resume_analyses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  jdTitle: text("jd_title").notNull(),
  atsScore: integer("ats_score").notNull(),
  breakdownJson: text("breakdown_json").notNull(),
  missingKeywordsJson: text("missing_keywords_json").notNull(),
  rewritesJson: text("rewrites_json").notNull(),
  sourceMode: text("source_mode").notNull(),
  createdAt: text("created_at").notNull(),
});

export const mockInterviews = sqliteTable("mock_interviews", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  role: text("role").notNull(),
  qaJson: text("qa_json").notNull(),
  rubricJson: text("rubric_json").notNull(),
  sourceMode: text("source_mode").notNull(),
  createdAt: text("created_at").notNull(),
});

export const internshipListings = sqliteTable("internship_listings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  company: text("company").notNull(),
  companyDomain: text("company_domain").notNull(),
  contactEmail: text("contact_email").notNull(),
  recruiterName: text("recruiter_name").notNull().default("Campus Hiring Team"),
  location: text("location").notNull(),
  workMode: text("work_mode").notNull().default("Hybrid"),
  durationLabel: text("duration_label").notNull().default("3 months"),
  stipendInr: integer("stipend_inr").notNull(),
  stipendLabel: text("stipend_label").notNull(),
  requiresFee: integer("requires_fee", { mode: "boolean" }).notNull().default(false),
  eligibility: text("eligibility").notNull().default("TY / SY B.Sc. AI, CS, IT or related field"),
  deadline: text("deadline").notNull().default("2026-12-30"),
  verificationState: text("verification_state").notNull().default("basic_checked"),
  skillsJson: text("skills_json").notNull(),
  description: text("description").notNull(),
  riskFlagsJson: text("risk_flags_json").notNull().default("[]"),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(true),
});

export const listingReports = sqliteTable("listing_reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  listingId: integer("listing_id")
    .notNull()
    .references(() => internshipListings.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  reportedAt: text("reported_at").notNull(),
});

// ============================================================================
// DOMAIN D: Privacy & Consent Controls
// ============================================================================

export const consentRecords = sqliteTable("consent_records", {
  domain: text("domain").primaryKey(), // "location" | "finance" | "career_sharing"
  granted: integer("granted", { mode: "boolean" }).notNull().default(false),
  retentionSummary: text("retention_summary").notNull(),
  updatedAt: text("updated_at").notNull(),
});
