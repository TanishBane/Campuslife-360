import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DemoFallbackLLMProvider } from "@/lib/llm/fallback";
import { getLLMProvider } from "@/lib/llm";
import { parseTimetableTextHeuristic } from "@/lib/ocr/tesseract-fallback";

const extractRequestSchema = z.object({
  imageBase64: z.string().min(10),
  mimeType: z.string().default("image/png"),
  ocrTextHint: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = extractRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const provider = getLLMProvider();
  try {
    if (process.env.GEMINI_API_KEY?.trim()) {
      const result = await provider.extractTimetable(
        parsed.data.imageBase64,
        parsed.data.mimeType
      );
      return NextResponse.json(result);
    }
  } catch {
    // Fall through to Tesseract heuristic / demo fallback
  }

  if (parsed.data.ocrTextHint) {
    const heuristic = parseTimetableTextHeuristic(parsed.data.ocrTextHint);
    if (heuristic) {
      return NextResponse.json(heuristic);
    }
  }

  const fallback = await new DemoFallbackLLMProvider().extractTimetable();
  return NextResponse.json(fallback);
}
