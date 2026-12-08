import { desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { updateBudgetProfile } from "@/db/repositories/coach.repo";
import {
  getPrivacyDashboard,
  updateConsent,
  updateRecruiterShare,
  type PrivacyDashboardData,
} from "@/db/repositories/privacy.repo";
import {
  budgetProfiles,
  careerProfiles,
  consentRecords,
  studentSettings,
} from "@/db/schema.sqlite";
import { seedDemoData } from "@/db/seed";

function safeJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export interface SettingsDashboardData {
  profile: {
    studentName: string;
    collegeName: string;
    branch: string;
    semester: string;
  };
  attendance: {
    threshold: number;
    campusLat: number;
    campusLng: number;
    campusRadiusMeters: number;
    simulateCampusPresence: boolean;
  };
  locationConsent: {
    granted: boolean;
    retentionSummary: string;
    updatedAt: string;
  };
  finance: {
    monthlyAllowanceInr: number;
    fixedCostsInr: number;
    savingsGoalInr: number;
  };
  career: {
    headline: string;
    skills: string[];
    interests: string[];
    shareHeadline: boolean;
    shareSkills: boolean;
    shareProjects: boolean;
  };
  notifications: {
    attendanceRisk: boolean;
    eodReview: boolean;
    budgetNudges: boolean;
    splitReminders: boolean;
  };
  privacy: PrivacyDashboardData;
}

export async function getSettingsDashboard(): Promise<SettingsDashboardData> {
  await ensureDbReady();
  await seedDemoData(false);

  const [[settings], [budget], [career], [locConsent], privacy] = await Promise.all([
    db.select().from(studentSettings).where(eq(studentSettings.id, 1)),
    db.select().from(budgetProfiles).orderBy(desc(budgetProfiles.id)),
    db.select().from(careerProfiles).where(eq(careerProfiles.id, 1)),
    db.select().from(consentRecords).where(eq(consentRecords.domain, "location")),
    getPrivacyDashboard(),
  ]);

  return {
    profile: {
      studentName: settings?.studentName ?? "Tanish Sharma (Demo)",
      collegeName: settings?.collegeName ?? "NM College & SVKM Campus, Vile Parle, Mumbai",
      branch: settings?.branch ?? "B.Sc. AI & Data Analytics",
      semester: settings?.semester ?? "Semester VI (TY)",
    },
    attendance: {
      threshold: settings?.attendanceThreshold ?? 75,
      campusLat: settings?.campusLat ?? 19.1032,
      campusLng: settings?.campusLng ?? 72.8369,
      campusRadiusMeters: settings?.campusRadiusMeters ?? 250,
      simulateCampusPresence: settings?.simulateCampusPresence ?? false,
    },
    locationConsent: {
      granted: locConsent?.granted ?? false,
      retentionSummary:
        locConsent?.retentionSummary ??
        "Foreground-only while app is open. Stores boolean campus proximity for 24 hours; never raw GPS trails.",
      updatedAt: locConsent?.updatedAt ?? new Date().toISOString(),
    },
    finance: {
      monthlyAllowanceInr: budget?.monthlyAllowanceInr ?? 12000,
      fixedCostsInr: budget?.fixedCostsInr ?? 4500,
      savingsGoalInr: budget?.savingsGoalInr ?? 2500,
    },
    career: {
      headline: career?.headline ?? "B.Sc. AI & Data Analytics Student • NM College",
      skills: career ? safeJsonArray(career.skillsJson) : [],
      interests: career ? safeJsonArray(career.interestsJson) : [],
      shareHeadline: career?.shareHeadline ?? true,
      shareSkills: career?.shareSkills ?? true,
      shareProjects: career?.shareProjects ?? true,
    },
    notifications: {
      attendanceRisk: settings?.notifyAttendanceRisk ?? true,
      eodReview: settings?.notifyEodReview ?? true,
      budgetNudges: settings?.notifyBudgetNudges ?? true,
      splitReminders: settings?.notifySplitReminders ?? true,
    },
    privacy,
  };
}

export async function updateSettingsDashboard(patch: {
  profile?: {
    studentName?: string;
    collegeName?: string;
    branch?: string;
    semester?: string;
  };
  attendance?: {
    threshold?: number;
    campusRadiusMeters?: number;
    simulateCampusPresence?: boolean;
  };
  locationConsent?: boolean;
  finance?: {
    monthlyAllowanceInr: number;
    fixedCostsInr: number;
    savingsGoalInr: number;
  };
  career?: {
    headline?: string;
    skills?: string[];
    interests?: string[];
  };
  notifications?: {
    attendanceRisk?: boolean;
    eodReview?: boolean;
    budgetNudges?: boolean;
    splitReminders?: boolean;
  };
  recruiterShare?: {
    shareHeadline?: boolean;
    shareSkills?: boolean;
    shareProjects?: boolean;
  };
}): Promise<SettingsDashboardData> {
  await ensureDbReady();

  const [existingSettings] = await db
    .select()
    .from(studentSettings)
    .where(eq(studentSettings.id, 1));
  if (!existingSettings) {
    await db.insert(studentSettings).values({ id: 1 });
  }

  const settingsUpdates: Partial<typeof studentSettings.$inferInsert> = {};
  if (patch.profile?.studentName !== undefined) {
    settingsUpdates.studentName = patch.profile.studentName.trim();
  }
  if (patch.profile?.collegeName !== undefined) {
    settingsUpdates.collegeName = patch.profile.collegeName.trim();
  }
  if (patch.profile?.branch !== undefined) {
    settingsUpdates.branch = patch.profile.branch.trim();
  }
  if (patch.profile?.semester !== undefined) {
    settingsUpdates.semester = patch.profile.semester.trim();
  }
  if (patch.attendance?.threshold !== undefined) {
    settingsUpdates.attendanceThreshold = Math.max(50, Math.min(100, Math.round(patch.attendance.threshold)));
  }
  if (patch.attendance?.campusRadiusMeters !== undefined) {
    settingsUpdates.campusRadiusMeters = Math.max(50, Math.min(2000, Math.round(patch.attendance.campusRadiusMeters)));
  }
  if (patch.attendance?.simulateCampusPresence !== undefined) {
    settingsUpdates.simulateCampusPresence = patch.attendance.simulateCampusPresence;
  }
  if (patch.notifications?.attendanceRisk !== undefined) {
    settingsUpdates.notifyAttendanceRisk = patch.notifications.attendanceRisk;
  }
  if (patch.notifications?.eodReview !== undefined) {
    settingsUpdates.notifyEodReview = patch.notifications.eodReview;
  }
  if (patch.notifications?.budgetNudges !== undefined) {
    settingsUpdates.notifyBudgetNudges = patch.notifications.budgetNudges;
  }
  if (patch.notifications?.splitReminders !== undefined) {
    settingsUpdates.notifySplitReminders = patch.notifications.splitReminders;
  }

  if (Object.keys(settingsUpdates).length > 0) {
    await db
      .update(studentSettings)
      .set(settingsUpdates)
      .where(eq(studentSettings.id, 1));
  }

  if (patch.locationConsent !== undefined) {
    await updateConsent("location", patch.locationConsent);
  }

  if (patch.finance) {
    await updateBudgetProfile(patch.finance);
  }

  if (patch.career) {
    const [existingCareer] = await db
      .select()
      .from(careerProfiles)
      .where(eq(careerProfiles.id, 1));
    if (!existingCareer) {
      await db.insert(careerProfiles).values({
        id: 1,
        headline: patch.career.headline?.trim() || "Student • NM College",
        skillsJson: JSON.stringify(patch.career.skills ?? []),
        interestsJson: JSON.stringify(patch.career.interests ?? []),
        isDemo: false,
      });
    } else {
      const careerUpdates: Partial<typeof careerProfiles.$inferInsert> = {};
      if (patch.career.headline !== undefined) {
        careerUpdates.headline = patch.career.headline.trim();
      }
      if (patch.career.skills !== undefined) {
        careerUpdates.skillsJson = JSON.stringify(
          patch.career.skills.map((s) => s.trim()).filter(Boolean)
        );
      }
      if (patch.career.interests !== undefined) {
        careerUpdates.interestsJson = JSON.stringify(
          patch.career.interests.map((s) => s.trim()).filter(Boolean)
        );
      }
      if (Object.keys(careerUpdates).length > 0) {
        await db
          .update(careerProfiles)
          .set(careerUpdates)
          .where(eq(careerProfiles.id, 1));
      }
    }
  }

  if (patch.recruiterShare) {
    await updateRecruiterShare(patch.recruiterShare);
  }

  return getSettingsDashboard();
}
