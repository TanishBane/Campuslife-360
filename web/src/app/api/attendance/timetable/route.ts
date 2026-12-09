import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getFullTimetable,
  saveConfirmedTimetable,
} from "@/db/repositories/attendance.repo";
import { apiErrorResponse, parseJsonBody } from "@/lib/api-response";
import { ExtractedTimetableSlotSchema } from "@/lib/llm/schemas";

export async function GET() {
  try {
    return NextResponse.json({ slots: await getFullTimetable() });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

const saveSchema = z.object({
  slots: z.array(ExtractedTimetableSlotSchema).min(1).max(60),
});

export async function POST(request: NextRequest) {
  try {
    const data = await parseJsonBody(request, saveSchema);
    const saved = await saveConfirmedTimetable(data.slots);
    return NextResponse.json({ slots: saved });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
