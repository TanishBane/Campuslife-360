import { GoogleGenAI, Type } from "@google/genai";
import type { LLMProvider } from "./provider";
import {
  BulletRewriteSchema,
  InterviewRubricSchema,
  TimetableExtractionSchema,
  type BulletRewriteResult,
  type InterviewRubricResult,
  type ProviderResponse,
  type TimetableExtractionResult,
} from "./schemas";

async function withTimeout<T>(promise: Promise<T>, ms = 12_000): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("LLM request timed out")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function hasUnverifiedNumbers(outputText: string, sourceText: string): boolean {
  const outputNums = outputText.match(/\d+(?:[.,]\d+)?%?/g) ?? [];
  if (outputNums.length === 0) return false;
  const normalizedSource = sourceText.replace(/,/g, "");
  return outputNums.some((num) => !normalizedSource.includes(num.replace(/,/g, "")));
}

export class GeminiLLMProvider implements LLMProvider {
  private client: GoogleGenAI;
  private model: string;

  constructor(apiKey: string, model = process.env.GEMINI_MODEL || "gemini-2.5-flash") {
    this.client = new GoogleGenAI({ apiKey });
    this.model = model;
  }

  async extractTimetable(
    imageBase64: string,
    mimeType: string
  ): Promise<ProviderResponse<TimetableExtractionResult>> {
    const response = await withTimeout(
      this.client.models.generateContent({
        model: this.model,
        contents: [
          {
            inlineData: {
              data: imageBase64,
              mimeType,
            },
          },
          {
            text: "Extract the weekly college class timetable into JSON. Use weekday 1=Monday through 6=Saturday and 24-hour HH:MM times. Add a warning if any cell is blurry or ambiguous.",
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: Type.OBJECT,
            properties: {
              slots: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subjectCode: { type: Type.STRING },
                    subjectName: { type: Type.STRING },
                    weekday: { type: Type.INTEGER },
                    startTime: { type: Type.STRING },
                    endTime: { type: Type.STRING },
                    room: { type: Type.STRING },
                  },
                  required: ["subjectCode", "subjectName", "weekday", "startTime", "endTime"],
                },
              },
              warnings: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["slots"],
          },
        },
      })
    );

    const parsed = TimetableExtractionSchema.parse(JSON.parse(response.text ?? "{}"));
    return {
      data: parsed,
      sourceMode: "gemini",
      disclosure:
        "Extracted via Gemini Vision. Always review and edit extracted slots before saving.",
    };
  }

  async rewriteResumeBullet(params: {
    bullet: string;
    jobDescription: string;
    sourceResumeText: string;
  }): Promise<ProviderResponse<BulletRewriteResult>> {
    const response = await withTimeout(
      this.client.models.generateContent({
        model: this.model,
        contents: `Rewrite the resume bullet to align with the job description.
CRITICAL HONESTY RULE: Add measurable impact or numbers ONLY if explicitly supported by the source resume text or original bullet. NEVER fabricate metrics, percentages, or user counts.

Original bullet: ${params.bullet}
Target JD: ${params.jobDescription}
Source resume text: ${params.sourceResumeText}`,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: Type.OBJECT,
            properties: {
              originalBullet: { type: Type.STRING },
              improvedBullet: { type: Type.STRING },
              rationale: { type: Type.STRING },
              groundedInSource: { type: Type.BOOLEAN },
            },
            required: ["originalBullet", "improvedBullet", "rationale", "groundedInSource"],
          },
        },
      })
    );

    const parsed = BulletRewriteSchema.parse(JSON.parse(response.text ?? "{}"));
    const fabricatedNumbers = hasUnverifiedNumbers(
      parsed.improvedBullet,
      `${params.sourceResumeText} ${params.bullet}`
    );
    return {
      data: fabricatedNumbers
        ? {
            ...parsed,
            groundedInSource: false,
            rationale: `${parsed.rationale} (Note: verify numbers against your source resume.)`,
          }
        : parsed,
      sourceMode: "gemini",
      disclosure: "AI suggestion (Gemini). AI feedback may be imperfect; verify all claims.",
    };
  }

  async evaluateMockInterview(params: {
    role: string;
    question: string;
    answer: string;
  }): Promise<ProviderResponse<InterviewRubricResult>> {
    const response = await withTimeout(
      this.client.models.generateContent({
        model: this.model,
        contents: `Evaluate this student mock-interview answer for a ${params.role} internship.
Question: ${params.question}
Answer: ${params.answer}
Score 1-10 on clarity, STAR structure, and role relevance. Be constructive and concise.`,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: Type.OBJECT,
            properties: {
              clarityScore: { type: Type.INTEGER },
              starStructureScore: { type: Type.INTEGER },
              roleRelevanceScore: { type: Type.INTEGER },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              sampleBetterOpening: { type: Type.STRING },
            },
            required: [
              "clarityScore",
              "starStructureScore",
              "roleRelevanceScore",
              "strengths",
              "improvements",
              "sampleBetterOpening",
            ],
          },
        },
      })
    );

    const parsed = InterviewRubricSchema.parse(JSON.parse(response.text ?? "{}"));
    return {
      data: parsed,
      sourceMode: "gemini",
      disclosure: "AI evaluation (Gemini). AI feedback may be imperfect.",
    };
  }
}
