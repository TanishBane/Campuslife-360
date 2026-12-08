import { desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { careerProfiles, mockInterviews, resumeAnalyses } from "@/db/schema.sqlite";
import { seedDemoData } from "@/db/seed";

export interface AtsScoreOutput {
  overall_score: number;
  keywords_score: number;
  structure_score: number;
  relevance_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  extracted_text?: string;
  source_mode?: string;
}

export async function getCareerOverview() {
  await ensureDbReady();
  await seedDemoData(false);

  const [profile] = await db.select().from(careerProfiles).where(eq(careerProfiles.id, 1));
  const analyses = await db.select().from(resumeAnalyses).orderBy(desc(resumeAnalyses.id)).limit(5);
  const interviews = await db.select().from(mockInterviews).orderBy(desc(mockInterviews.id)).limit(5);

  return {
    profile: profile
      ? {
          headline: profile.headline,
          skills: JSON.parse(profile.skillsJson) as string[],
          projects: JSON.parse(profile.projectsJson) as Array<{ title: string; summary: string }>,
          resumeText: profile.resumeText,
        }
      : {
          headline: "",
          skills: [],
          projects: [],
          resumeText: "",
        },
    analyses: analyses.map((a) => ({
      id: a.id,
      jdTitle: a.jdTitle,
      atsScore: a.atsScore,
      breakdown: JSON.parse(a.breakdownJson),
      missingKeywords: JSON.parse(a.missingKeywordsJson) as string[],
      sourceMode: a.sourceMode,
      createdAt: a.createdAt,
    })),
    interviews: interviews.map((i) => ({
      id: i.id,
      role: i.role,
      qa: JSON.parse(i.qaJson),
      rubric: JSON.parse(i.rubricJson),
      sourceMode: i.sourceMode,
      createdAt: i.createdAt,
    })),
  };
}

export function fallbackAtsScore(resumeText: string, jobDescription: string): AtsScoreOutput {
  const resumeLower = resumeText.toLowerCase();
  const jdTokens = Array.from(
    new Set(
      jobDescription
        .toLowerCase()
        .match(/\b[a-z][a-z0-9+#.-]{2,}\b/g)
        ?.filter((w) => !["with", "that", "this", "from", "will", "your", "role", "intern"].includes(w)) ?? []
    )
  ).slice(0, 25);

  const matched = jdTokens.filter((t) => resumeLower.includes(t));
  const missing = jdTokens.filter((t) => !resumeLower.includes(t)).slice(0, 10);
  const keywordsScore = Math.round((matched.length / Math.max(1, jdTokens.length)) * 100);
  const structureScore = Math.min(100, 45 + (resumeText.split(/\s+/).length >= 40 ? 35 : 15));
  const relevanceScore = Math.min(100, Math.round(keywordsScore * 0.9 + 10));
  const overall = Math.round(0.45 * keywordsScore + 0.3 * relevanceScore + 0.25 * structureScore);

  return {
    overall_score: overall,
    keywords_score: keywordsScore,
    structure_score: structureScore,
    relevance_score: relevanceScore,
    matched_keywords: matched.slice(0, 12),
    missing_keywords: missing,
    extracted_text: resumeText,
    source_mode: "ts_fallback",
  };
}

export async function saveResumeAnalysis(params: {
  jdTitle: string;
  ats: AtsScoreOutput;
  sourceMode: string;
}) {
  await ensureDbReady();
  await db.insert(resumeAnalyses).values({
    jdTitle: params.jdTitle,
    atsScore: params.ats.overall_score,
    breakdownJson: JSON.stringify({
      keywords: params.ats.keywords_score,
      structure: params.ats.structure_score,
      relevance: params.ats.relevance_score,
      matchedKeywords: params.ats.matched_keywords,
    }),
    missingKeywordsJson: JSON.stringify(params.ats.missing_keywords),
    rewritesJson: "[]",
    sourceMode: params.sourceMode,
    createdAt: new Date().toISOString(),
  });
}

export async function saveMockInterview(params: {
  role: string;
  question: string;
  answer: string;
  rubric: unknown;
  sourceMode: string;
}) {
  await ensureDbReady();
  await db.insert(mockInterviews).values({
    role: params.role,
    qaJson: JSON.stringify({ question: params.question, answer: params.answer }),
    rubricJson: JSON.stringify(params.rubric),
    sourceMode: params.sourceMode,
    createdAt: new Date().toISOString(),
  });
}
