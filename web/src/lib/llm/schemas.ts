import { z } from "zod";

export const ExtractedTimetableSlotSchema = z.object({
  subjectCode: z.string().min(1),
  subjectName: z.string().min(1),
  weekday: z.number().int().min(1).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  room: z.string().default(""),
});

export const TimetableExtractionSchema = z.object({
  slots: z.array(ExtractedTimetableSlotSchema).min(1),
  warnings: z.array(z.string()).default([]),
});

export type TimetableExtractionResult = z.infer<typeof TimetableExtractionSchema>;

export const BulletRewriteSchema = z.object({
  originalBullet: z.string(),
  improvedBullet: z.string(),
  rationale: z.string(),
  groundedInSource: z.boolean(),
});

export type BulletRewriteResult = z.infer<typeof BulletRewriteSchema>;

export const InterviewRubricSchema = z.object({
  clarityScore: z.number().int().min(1).max(10),
  starStructureScore: z.number().int().min(1).max(10),
  roleRelevanceScore: z.number().int().min(1).max(10),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  sampleBetterOpening: z.string(),
});

export type InterviewRubricResult = z.infer<typeof InterviewRubricSchema>;

export interface ProviderResponse<T> {
  data: T;
  sourceMode: "gemini" | "tesseract_fallback" | "demo_fallback";
  disclosure: string;
  degraded?: boolean;
  fallbackReason?: string;
}
