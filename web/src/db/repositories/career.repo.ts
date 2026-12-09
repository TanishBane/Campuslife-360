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

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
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
          skills: safeJsonParse<string[]>(profile.skillsJson, []),
          projects: safeJsonParse<Array<{ title: string; summary: string }>>(profile.projectsJson, []),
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
      breakdown: safeJsonParse(a.breakdownJson, {}),
      missingKeywords: safeJsonParse<string[]>(a.missingKeywordsJson, []),
      sourceMode: a.sourceMode,
      createdAt: a.createdAt,
    })),
    interviews: interviews.map((i) => ({
      id: i.id,
      role: i.role,
      qa: safeJsonParse(i.qaJson, { question: "", answer: "" }),
      rubric: safeJsonParse(i.rubricJson, {}),
      sourceMode: i.sourceMode,
      createdAt: i.createdAt,
    })),
  };
}

const KNOWN_SKILLS = [
  "python",
  "sql",
  "pandas",
  "numpy",
  "scikit-learn",
  "fastapi",
  "react",
  "typescript",
  "javascript",
  "next.js",
  "tailwind",
  "excel",
  "power bi",
  "docker",
  "git",
  "nlp",
  "ai",
  "ml",
  "statistics",
];

export function fallbackAtsScore(resumeText: string, jobDescription: string): AtsScoreOutput {
  const cleanResume = resumeText.trim();
  const cleanJd = jobDescription.trim();
  if (!cleanResume || !cleanJd) {
    return {
      overall_score: 0,
      keywords_score: 0,
      structure_score: 0,
      relevance_score: 0,
      matched_keywords: [],
      missing_keywords: [],
      extracted_text: cleanResume,
      source_mode: "ts_fallback",
    };
  }

  const resumeLower = cleanResume.toLowerCase();
  const jdLower = cleanJd.toLowerCase();
  const knownInJd = KNOWN_SKILLS.filter((sk) => jdLower.includes(sk));
  const regexTokens =
    jdLower
      .match(/\b[a-z][a-z0-9+#.-]{2,}\b/g)
      ?.filter((w) => !["with", "that", "this", "from", "will", "your", "role", "intern"].includes(w)) ?? [];
  const jdTokens = Array.from(new Set([...knownInJd, ...regexTokens])).slice(0, 25);

  const matched = jdTokens.filter((t) => resumeLower.includes(t));
  const missing = jdTokens.filter((t) => !resumeLower.includes(t)).slice(0, 10);
  const keywordsScore = Math.min(100, Math.round((matched.length / Math.max(1, jdTokens.length)) * 100));
  const structureScore = Math.min(100, 45 + (cleanResume.split(/\s+/).length >= 40 ? 35 : 15));
  const relevanceScore = Math.min(100, Math.round(keywordsScore * 0.9 + 10));
  const overall = Math.max(
    5,
    Math.min(98, Math.round(0.45 * keywordsScore + 0.3 * relevanceScore + 0.25 * structureScore))
  );

  return {
    overall_score: overall,
    keywords_score: keywordsScore,
    structure_score: structureScore,
    relevance_score: relevanceScore,
    matched_keywords: matched.slice(0, 12),
    missing_keywords: missing,
    extracted_text: cleanResume,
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
