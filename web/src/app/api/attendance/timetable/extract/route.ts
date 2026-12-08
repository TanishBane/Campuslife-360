import { NextResponse } from "next/server";
import { z } from "zod";
import { getLLMProvider } from "@/lib/llm";
import { parseTimetableTextHeuristic } from "@/lib/ocr/tesseract-fallback";
import { parseJsonBody, withApiHandler } from "@/lib/resilience/api-handler";

const extractRequestSchema = z.object({
  imageBase64: z.string().min(10),
  mimeType: z.string().default("image/png"),
  ocrTextHint: z.string().optional(),
});

export const POST = withApiHandler(async (request) => {
  const body = await request.json();
  const { imageBase64, mimeType, ocrTextHint } = parseJsonBody(extractRequestSchema, body);

  const result = await getLLMProvider().extractTimetable(imageBase64, mimeType);
  if (result.sourceMode !== "demo_fallback") {
    return NextResponse.json(result);
  }

  if (ocrTextHint) {
    const heuristic = parseTimetableTextHeuristic(ocrTextHint);
    if (heuristic) {
      return NextResponse.json(heuristic);
    }
  }

  return NextResponse.json(result);
});
