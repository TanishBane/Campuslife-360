import type { ProviderResponse, TimetableExtractionResult } from "@/lib/llm/schemas";

const WEEKDAY_MAP: Record<string, number> = {
  mon: 1,
  monday: 1,
  tue: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

export function parseTimetableTextHeuristic(
  rawText: string
): ProviderResponse<TimetableExtractionResult> | null {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const slots: TimetableExtractionResult["slots"] = [];
  let currentDay = 1;

  for (const line of lines) {
    const dayMatch = line.match(/\b(monday|mon|tuesday|tue|wednesday|wed|thursday|thu|friday|fri|saturday|sat)\b/i);
    if (dayMatch) {
      currentDay = WEEKDAY_MAP[dayMatch[1].toLowerCase()] ?? currentDay;
    }
    const timeMatch = line.match(/(\d{1,2}:\d{2})\s*[-–to]+\s*(\d{1,2}:\d{2})/i);
    if (timeMatch) {
      const startTime = timeMatch[1].padStart(5, "0");
      const endTime = timeMatch[2].padStart(5, "0");
      const cleaned = line
        .replace(timeMatch[0], "")
        .replace(/\b(monday|mon|tuesday|tue|wednesday|wed|thursday|thu|friday|fri|saturday|sat)\b/gi, "")
        .trim();
      if (cleaned.length >= 2) {
        slots.push({
          subjectCode: `SUB${slots.length + 1}`,
          subjectName: cleaned.slice(0, 48),
          weekday: currentDay,
          startTime,
          endTime,
          room: "TBD",
        });
      }
    }
  }

  if (slots.length === 0) return null;

  return {
    sourceMode: "tesseract_fallback",
    disclosure:
      "Extracted via Tesseract.js OCR fallback. Please verify all subjects and timings before saving.",
    data: {
      slots,
      warnings: ["OCR heuristic used; verify room numbers and subject codes."],
    },
  };
}
