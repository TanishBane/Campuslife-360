import type { LLMProvider } from "./provider";
import type {
  BulletRewriteResult,
  InterviewRubricResult,
  ProviderResponse,
  TimetableExtractionResult,
} from "./schemas";

export class DemoFallbackLLMProvider implements LLMProvider {
  async extractTimetable(): Promise<ProviderResponse<TimetableExtractionResult>> {
    return {
      sourceMode: "demo_fallback",
      disclosure:
        "Demo fallback extraction (no GEMINI_API_KEY configured). Please review and edit every slot before saving.",
      data: {
        slots: [
          {
            subjectCode: "AID301",
            subjectName: "Machine Learning",
            weekday: 1,
            startTime: "08:30",
            endTime: "09:30",
            room: "CR-402",
          },
          {
            subjectCode: "AID302",
            subjectName: "Database Systems",
            weekday: 1,
            startTime: "09:30",
            endTime: "10:30",
            room: "Lab-2",
          },
          {
            subjectCode: "AID303",
            subjectName: "Econometrics & Stats",
            weekday: 2,
            startTime: "10:45",
            endTime: "11:45",
            room: "CR-305",
          },
          {
            subjectCode: "AID304",
            subjectName: "Python for Data Science",
            weekday: 3,
            startTime: "08:30",
            endTime: "09:30",
            room: "Lab-1",
          },
          {
            subjectCode: "AID305",
            subjectName: "Linear Algebra",
            weekday: 4,
            startTime: "09:30",
            endTime: "10:30",
            room: "CR-401",
          },
        ],
        warnings: [
          "Extracted using offline demo fallback. Verify subject names, weekdays, and timings before confirming.",
        ],
      },
    };
  }

  async rewriteResumeBullet(params: {
    bullet: string;
    jobDescription: string;
    sourceResumeText: string;
  }): Promise<ProviderResponse<BulletRewriteResult>> {
    const hasNumberInSource = /\d+/.test(params.sourceResumeText) || /\d+/.test(params.bullet);
    const trimmed = params.bullet.trim();
    const improvedBullet = hasNumberInSource
      ? `Engineered ${trimmed.replace(/^(built|made|worked on|created)\s+/i, "")}, aligning directly with target JD skills while keeping only source-verified scope.`
      : `Developed ${trimmed.replace(/^(built|made|worked on|created)\s+/i, "")} with structured documentation and reproducible workflow (no unverified metrics added).`;

    return {
      sourceMode: "demo_fallback",
      disclosure:
        "Demo fallback rewrite (no GEMINI_API_KEY configured). AI feedback may be imperfect; no metrics were fabricated.",
      data: {
        originalBullet: params.bullet,
        improvedBullet,
        rationale:
          "Starts with a stronger action verb and mirrors job-description terminology without inventing numbers absent from your resume.",
        groundedInSource: true,
      },
    };
  }

  async evaluateMockInterview(params: {
    role: string;
    question: string;
    answer: string;
  }): Promise<ProviderResponse<InterviewRubricResult>> {
    const wordCount = params.answer.trim().split(/\s+/).filter(Boolean).length;
    const hasExample = /project|built|team|dataset|result|when|situation/i.test(params.answer);
    const clarityScore = wordCount >= 25 ? 8 : wordCount >= 10 ? 6 : 4;
    const starStructureScore = hasExample ? 7 : 5;
    const roleRelevanceScore = wordCount >= 15 ? 8 : 5;

    return {
      sourceMode: "demo_fallback",
      disclosure:
        "Demo fallback evaluation (no GEMINI_API_KEY configured). AI feedback may be imperfect.",
      data: {
        clarityScore,
        starStructureScore,
        roleRelevanceScore,
        strengths: [
          wordCount >= 15
            ? "Provides a concise explanation with relevant context."
            : "Direct opening without unnecessary filler.",
          hasExample
            ? "References concrete project or practical experience."
            : "Addresses the core prompt directly.",
        ],
        improvements: [
          "Structure your response explicitly using Situation, Task, Action, and Result (STAR).",
          `Tie one specific technical trade-off back to the ${params.role} role.`,
        ],
        sampleBetterOpening: `In my recent ${params.role} project, we faced [specific challenge]. I took ownership of [action] using [tool/method], which resulted in [verified outcome].`,
      },
    };
  }
}
