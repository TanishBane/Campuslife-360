import { NextResponse } from "next/server";
import { z } from "zod";
import { getFullTimetable, saveConfirmedTimetable } from "@/db/repositories/attendance.repo";
import { ExtractedTimetableSlotSchema } from "@/lib/llm/schemas";
import { parseJsonBody, withApiHandler } from "@/lib/resilience/api-handler";

export const GET = withApiHandler(async () => {
  return NextResponse.json({ slots: await getFullTimetable() });
});

const saveSchema = z.object({
  slots: z.array(ExtractedTimetableSlotSchema).min(1),
});

export const POST = withApiHandler(async (request) => {
  const data = parseJsonBody(saveSchema, await request.json());
  const saved = await saveConfirmedTimetable(data.slots);
  return NextResponse.json({ slots: saved });
});
