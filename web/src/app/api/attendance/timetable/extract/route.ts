import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorResponse, parseJsonBody } from "@/lib/api-response";
import { getLLMProvider } from "@/lib/llm";
import { DemoFallbackLLMProvider } from "@/lib/llm/fallback";
import { parseTimetableTextHeuristic } from "@/lib/ocr/tesseract-fallback";

const extractRequestSchema = z.object({
  imageBase64: z.string().min(10).max(15_000_000),
  mimeType: z
    .enum(["image/png", "image/jpeg", "image/jpg", "image/webp"])
    .default("image/png"),
  ocrTextHint: z.string().max(50_000).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const data = await parseJsonBody(request, extractRequestSchema);

    const provider = getLLMProvider();
    try {
      if (process.env.GEMINI_API_KEY?.trim()) {
        const result = await provider.extractTimetable(data.imageBase64, data.mimeType);
        return NextResponse.json(result);
      }
    } catch {
      // Fall through to Tesseract heuristic / demo fallback
    }

    if (data.ocrTextHint) {
      const heuristic = parseTimetableTextHeuristic(data.ocrTextHint);
      if (heuristic) {
        return NextResponse.json(heuristic);
      }
    }

    const fallback = await new DemoFallbackLLMProvider().extractTimetable();
    return NextResponse.json(fallback);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
