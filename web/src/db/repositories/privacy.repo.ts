import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import {
  attendanceEntries,
  budgetProfiles,
  careerProfiles,
  consentRecords,
  expenses,
  locationSignals,
  splitGroups,
  studentSettings,
  subjects,
} from "@/db/schema.sqlite";
import { resetAllData, seedDemoData } from "@/db/seed";
import { NotFoundError } from "@/lib/api-response";

const DEFAULT_RETENTION_SUMMARIES: Record<string, string> = {
  location:
    "Foreground-only while app is open. Stores boolean campus proximity for 24 hours; never raw GPS trails.",
  finance: "Manual, CSV, and redacted SMS entries only. No automatic bank or UPI access.",
  career_sharing:
    "Recruiter previews read only opted-in Career Profile fields; zero access to Attendance or Finance.",
};

function safeJsonArray<T>(raw: string): T[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export interface PrivacyDashboardData {
  consents: Array<{
    domain: string;
    granted: boolean;
    retentionSummary: string;
    updatedAt: string;
  }>;
  recruiterShare: {
    shareHeadline: boolean;
    shareSkills: boolean;
    shareProjects: boolean;
  };
  recruiterPreview: {
    headline: string | null;
    skills: string[] | null;
    projects: Array<{ title: string; summary: string }> | null;
  };
}

export async function getPrivacyDashboard(): Promise<PrivacyDashboardData> {
  await ensureDbReady();
  await seedDemoData(false);

  const consents = await db.select().from(consentRecords);
  const [career] = await db.select().from(careerProfiles).where(eq(careerProfiles.id, 1));

  const shareHeadline = career?.shareHeadline ?? true;
  const shareSkills = career?.shareSkills ?? true;
  const shareProjects = career?.shareProjects ?? true;

  // Recruiter preview reads ONLY opted-in career_profiles columns; zero access to Domain A or B.
  const recruiterPreview = {
    headline: shareHeadline && career ? career.headline : null,
    skills: shareSkills && career ? safeJsonArray<string>(career.skillsJson) : null,
    projects:
      shareProjects && career
        ? safeJsonArray<{ title: string; summary: string }>(career.projectsJson)
        : null,
  };

  return {
    consents,
    recruiterShare: { shareHeadline, shareSkills, shareProjects },
    recruiterPreview,
  };
}

export async function updateConsent(domain: string, granted: boolean): Promise<void> {
  await ensureDbReady();
  const nowIso = new Date().toISOString();
  const existing = await db
    .select()
    .from(consentRecords)
    .where(eq(consentRecords.domain, domain));

  if (existing.length > 0) {
    await db
      .update(consentRecords)
      .set({ granted, updatedAt: nowIso })
      .where(eq(consentRecords.domain, domain));
    return;
  }

  await db.insert(consentRecords).values({
    domain,
    granted,
    retentionSummary: DEFAULT_RETENTION_SUMMARIES[domain] ?? "User-controlled domain consent.",
    updatedAt: nowIso,
  });
}

export async function updateRecruiterShare(patch: {
  shareHeadline?: boolean;
  shareSkills?: boolean;
  shareProjects?: boolean;
}): Promise<void> {
  await ensureDbReady();
  const [existing] = await db.select().from(careerProfiles).where(eq(careerProfiles.id, 1));
  if (!existing) {
    throw new NotFoundError("Career profile not found. Load demo data or create a profile first.");
  }
  await db.update(careerProfiles).set(patch).where(eq(careerProfiles.id, 1));
}

export async function exportAllUserData() {
  await ensureDbReady();
  return {
    exportedAt: new Date().toISOString(),
    domains: {
      academicAndLocation: {
        subjects: await db.select().from(subjects),
        attendanceEntries: await db.select().from(attendanceEntries),
        locationSignals: await db.select().from(locationSignals),
      },
      financeAndSplits: {
        budgetProfiles: await db.select().from(budgetProfiles),
        expenses: await db.select().from(expenses),
        splitGroups: await db.select().from(splitGroups),
      },
      careerProfile: await db.select().from(careerProfiles),
      consents: await db.select().from(consentRecords),
    },
  };
}

export async function deleteAllUserData(): Promise<void> {
  await resetAllData();
  const nowIso = new Date().toISOString();
  await db.insert(studentSettings).values({
    id: 1,
    studentName: "Student",
    collegeName: "NM College, Vile Parle, Mumbai",
    attendanceThreshold: 75,
    campusLat: 19.1032,
    campusLng: 72.8369,
    campusRadiusMeters: 250,
    simulateCampusPresence: false,
    demoDayOffset: 0,
  });
  await db.insert(consentRecords).values([
    {
      domain: "location",
      granted: false,
      retentionSummary: DEFAULT_RETENTION_SUMMARIES.location,
      updatedAt: nowIso,
    },
    {
      domain: "finance",
      granted: false,
      retentionSummary: DEFAULT_RETENTION_SUMMARIES.finance,
      updatedAt: nowIso,
    },
    {
      domain: "career_sharing",
      granted: false,
      retentionSummary: DEFAULT_RETENTION_SUMMARIES.career_sharing,
      updatedAt: nowIso,
    },
  ]);
}
