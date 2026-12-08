import { z } from "zod";

const HHMM_REGEX = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export const ExtractedTimetableSlotSchema = z
  .object({
    subjectCode: z.string().trim().min(1).max(24),
    subjectName: z.string().trim().min(1).max(120),
    weekday: z.number().int().min(1).max(6),
    startTime: z.string().regex(HHMM_REGEX, "Use 24-hour HH:MM format"),
    endTime: z.string().regex(HHMM_REGEX, "Use 24-hour HH:MM format"),
    room: z.string().trim().max(40).default(""),
  })
  .refine((slot) => slot.endTime > slot.startTime, {
    message: "endTime must be after startTime",
    path: ["endTime"],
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
}
