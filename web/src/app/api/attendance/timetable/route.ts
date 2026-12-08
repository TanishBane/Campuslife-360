import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getFullTimetable,
  saveConfirmedTimetable,
} from "@/db/repositories/attendance.repo";
import { ExtractedTimetableSlotSchema } from "@/lib/llm/schemas";

export async function GET() {
  return NextResponse.json({ slots: await getFullTimetable() });
}

const saveSchema = z.object({
  slots: z.array(ExtractedTimetableSlotSchema).min(1),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const saved = await saveConfirmedTimetable(parsed.data.slots);
  return NextResponse.json({ slots: saved });
}
