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
  subjects,
} from "@/db/schema.sqlite";
import { resetAllData, seedDemoData } from "@/db/seed";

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
    skills: shareSkills && career ? (JSON.parse(career.skillsJson) as string[]) : null,
    projects:
      shareProjects && career
        ? (JSON.parse(career.projectsJson) as Array<{ title: string; summary: string }>)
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
  await db
    .update(consentRecords)
    .set({ granted, updatedAt: new Date().toISOString() })
    .where(eq(consentRecords.domain, domain));
}

export async function updateRecruiterShare(patch: {
  shareHeadline?: boolean;
  shareSkills?: boolean;
  shareProjects?: boolean;
}): Promise<void> {
  await ensureDbReady();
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
}
