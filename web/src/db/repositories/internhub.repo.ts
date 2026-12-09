import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { careerProfiles, internshipListings, listingReports } from "@/db/schema.sqlite";
import { seedDemoData } from "@/db/seed";
import { NotFoundError } from "@/lib/api-response";

export type VerificationState =
  | "verification_pending"
  | "basic_checked"
  | "additional_verified"
  | "flagged_for_review";

export const VERIFICATION_STATE_META: Record<
  VerificationState,
  { label: string; description: string }
> = {
  verification_pending: {
    label: "Verification pending",
    description:
      "Listing details are queued; domain and zero-fee checks have not been completed yet.",
  },
  basic_checked: {
    label: "Basic information checked",
    description:
      "Company domain format, non-free contact domain, and zero-fee wording passed basic automated checks. Still verify offer details independently.",
  },
  additional_verified: {
    label: "Additional verification completed",
    description:
      "Company domain matches contact email, zero-fee policy confirmed, and role metadata cross-checked in demo review. Not an endorsement or safety guarantee.",
  },
  flagged_for_review: {
    label: "Flagged for review",
    description:
      "Automated checks or community reports found items needing scrutiny (e.g. upfront fee, free email domain, or unrealistic stipend).",
  },
};

function safeJsonArray<T>(raw: string): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export interface InternListingView {
  id: number;
  title: string;
  company: string;
  companyDomain: string;
  contactEmail: string;
  recruiterName: string;
  location: string;
  workMode: string;
  durationLabel: string;
  stipendInr: number;
  stipendLabel: string;
  requiresFee: boolean;
  eligibility: string;
  deadline: string;
  verificationState: VerificationState;
  verificationLabel: string;
  verificationDescription: string;
  skills: string[];
  description: string;
  riskFlags: string[];
  matchScore: number;
  matchedSkills: string[];
  matchReasons: string[];
  reportCount: number;
  isDemo: boolean;
}

function buildListingView(
  row: typeof internshipListings.$inferSelect,
  studentSkillSet: Set<string>,
  projectEntries: Array<{ title: string; summary: string }>,
  reportCount: number
): InternListingView {
  const reqSkills = safeJsonArray<string>(row.skillsJson);
  const riskFlags = safeJsonArray<string>(row.riskFlagsJson);
  const projectText = projectEntries.map((p) => `${p.title} ${p.summary}`).join(" ").toLowerCase();

  const matchedSkills = reqSkills.filter(
    (sk) => studentSkillSet.has(sk.toLowerCase()) || projectText.includes(sk.toLowerCase())
  );
  const matchScore =
    reqSkills.length > 0 ? Math.round((matchedSkills.length / reqSkills.length) * 100) : 0;

  const rawState = (row.verificationState || "basic_checked") as VerificationState;
  const verificationState: VerificationState =
    riskFlags.length > 0 || row.requiresFee || reportCount > 0
      ? "flagged_for_review"
      : rawState in VERIFICATION_STATE_META
        ? rawState
        : "basic_checked";
  const meta = VERIFICATION_STATE_META[verificationState];

  const matchReasons: string[] = [];
  if (matchedSkills.length > 0) {
    matchReasons.push(
      `Matched because your profile lists ${matchedSkills.slice(0, 3).join(", ")}`
    );
  }
  const matchingProject = projectEntries.find((proj) =>
    reqSkills.some((sk) => `${proj.title} ${proj.summary}`.toLowerCase().includes(sk.toLowerCase()))
  );
  if (matchingProject) {
    matchReasons.push(`Relevant project experience: ${matchingProject.title}`);
  }
  if (!row.requiresFee && riskFlags.length === 0 && row.location.toLowerCase().includes("mumbai")) {
    matchReasons.push("Mumbai-accessible role with zero candidate fee");
  }
  if (matchReasons.length === 0) {
    matchReasons.push("Listed in demo catalog for exploration; add matching skills to refine score");
  }

  return {
    id: row.id,
    title: row.title,
    company: row.company,
    companyDomain: row.companyDomain,
    contactEmail: row.contactEmail,
    recruiterName: row.recruiterName || "Campus Hiring Team",
    location: row.location,
    workMode: row.workMode || "Hybrid",
    durationLabel: row.durationLabel || "3 months",
    stipendInr: row.stipendInr,
    stipendLabel: row.stipendLabel,
    requiresFee: row.requiresFee,
    eligibility: row.eligibility || "SY / TY B.Sc. AI, CS, IT or related degree",
    deadline: row.deadline || "2026-12-30",
    verificationState,
    verificationLabel: meta.label,
    verificationDescription: meta.description,
    skills: reqSkills,
    description: row.description,
    riskFlags,
    matchScore,
    matchedSkills,
    matchReasons,
    reportCount,
    isDemo: row.isDemo,
  };
}

export async function getInternHubListings(): Promise<{
  studentSkills: string[];
  verificationLegend: typeof VERIFICATION_STATE_META;
  listings: InternListingView[];
}> {
  await ensureDbReady();
  await seedDemoData(false);

  // Domain C only: never reads Domain A (attendance) or Domain B (finance)
  const [profile] = await db.select().from(careerProfiles).where(eq(careerProfiles.id, 1));
  const studentSkills: string[] = profile ? safeJsonArray<string>(profile.skillsJson) : [];
  const projectEntries = profile
    ? safeJsonArray<{ title: string; summary: string }>(profile.projectsJson)
    : [];
  const studentSkillSet = new Set(studentSkills.map((s) => s.toLowerCase()));

  const rows = await db.select().from(internshipListings);
  const reports = await db.select().from(listingReports);
  const reportCounts = new Map<number, number>();
  for (const r of reports) {
    reportCounts.set(r.listingId, (reportCounts.get(r.listingId) ?? 0) + 1);
  }

  const listings: InternListingView[] = rows.map((row) =>
    buildListingView(row, studentSkillSet, projectEntries, reportCounts.get(row.id) ?? 0)
  );

  // Sort clean matches first by matchScore descending
  listings.sort((a, b) => {
    const aFlagged = a.verificationState === "flagged_for_review" ? 1 : 0;
    const bFlagged = b.verificationState === "flagged_for_review" ? 1 : 0;
    if (aFlagged !== bFlagged) return aFlagged - bFlagged;
    return b.matchScore - a.matchScore;
  });

  return { studentSkills, verificationLegend: VERIFICATION_STATE_META, listings };
}

export async function getInternHubListingById(listingId: number): Promise<{
  studentSkills: string[];
  verificationLegend: typeof VERIFICATION_STATE_META;
  listing: InternListingView;
}> {
  await ensureDbReady();
  await seedDemoData(false);

  const [row] = await db
    .select()
    .from(internshipListings)
    .where(eq(internshipListings.id, listingId));
  if (!row) throw new NotFoundError("Internship listing not found");

  const [profile] = await db.select().from(careerProfiles).where(eq(careerProfiles.id, 1));
  const studentSkills: string[] = profile ? safeJsonArray<string>(profile.skillsJson) : [];
  const projectEntries = profile
    ? safeJsonArray<{ title: string; summary: string }>(profile.projectsJson)
    : [];
  const studentSkillSet = new Set(studentSkills.map((s) => s.toLowerCase()));

  const reports = await db
    .select()
    .from(listingReports)
    .where(eq(listingReports.listingId, listingId));

  return {
    studentSkills,
    verificationLegend: VERIFICATION_STATE_META,
    listing: buildListingView(row, studentSkillSet, projectEntries, reports.length),
  };
}

export async function reportInternshipListing(listingId: number, reason: string): Promise<void> {
  await ensureDbReady();
  const [listing] = await db
    .select()
    .from(internshipListings)
    .where(eq(internshipListings.id, listingId));
  if (!listing) throw new NotFoundError("Internship listing not found");

  await db.insert(listingReports).values({
    listingId,
    reason: reason.trim(),
    reportedAt: new Date().toISOString(),
  });
}
