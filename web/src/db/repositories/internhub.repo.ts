import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { careerProfiles, internshipListings, listingReports } from "@/db/schema.sqlite";
import { seedDemoData } from "@/db/seed";

export interface InternListingView {
  id: number;
  title: string;
  company: string;
  companyDomain: string;
  contactEmail: string;
  location: string;
  stipendInr: number;
  stipendLabel: string;
  requiresFee: boolean;
  skills: string[];
  description: string;
  riskFlags: string[];
  matchScore: number;
  matchedSkills: string[];
  reportCount: number;
  isDemo: boolean;
}

export async function getInternHubListings(): Promise<{
  studentSkills: string[];
  listings: InternListingView[];
}> {
  await ensureDbReady();
  await seedDemoData(false);

  const [profile] = await db.select().from(careerProfiles).where(eq(careerProfiles.id, 1));
  const studentSkills: string[] = profile ? JSON.parse(profile.skillsJson) : [];
  const projectText = profile ? profile.projectsJson.toLowerCase() : "";
  const studentSkillSet = new Set(studentSkills.map((s) => s.toLowerCase()));

  const rows = await db.select().from(internshipListings);
  const reports = await db.select().from(listingReports);
  const reportCounts = new Map<number, number>();
  for (const r of reports) {
    reportCounts.set(r.listingId, (reportCounts.get(r.listingId) ?? 0) + 1);
  }

  const listings: InternListingView[] = rows.map((row) => {
    const reqSkills = JSON.parse(row.skillsJson) as string[];
    const matchedSkills = reqSkills.filter(
      (sk) => studentSkillSet.has(sk.toLowerCase()) || projectText.includes(sk.toLowerCase())
    );
    const matchScore =
      reqSkills.length > 0 ? Math.round((matchedSkills.length / reqSkills.length) * 100) : 0;

    return {
      id: row.id,
      title: row.title,
      company: row.company,
      companyDomain: row.companyDomain,
      contactEmail: row.contactEmail,
      location: row.location,
      stipendInr: row.stipendInr,
      stipendLabel: row.stipendLabel,
      requiresFee: row.requiresFee,
      skills: reqSkills,
      description: row.description,
      riskFlags: JSON.parse(row.riskFlagsJson) as string[],
      matchScore,
      matchedSkills,
      reportCount: reportCounts.get(row.id) ?? 0,
      isDemo: row.isDemo,
    };
  });

  // Sort clean matches first, or by matchScore descending
  listings.sort((a, b) => {
    const aFlagged = a.riskFlags.length > 0 ? 1 : 0;
    const bFlagged = b.riskFlags.length > 0 ? 1 : 0;
    if (aFlagged !== bFlagged) return aFlagged - bFlagged;
    return b.matchScore - a.matchScore;
  });

  return { studentSkills, listings };
}

export async function reportInternshipListing(listingId: number, reason: string): Promise<void> {
  await ensureDbReady();
  await db.insert(listingReports).values({
    listingId,
    reason: reason.trim(),
    reportedAt: new Date().toISOString(),
  });
}
