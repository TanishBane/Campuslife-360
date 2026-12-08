import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { reviewAttendanceEntry } from "@/db/repositories/attendance.repo";

const reviewSchema = z.object({
  entryId: z.number().int().positive(),
  status: z.enum(["present", "absent", "cancelled"]),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  await reviewAttendanceEntry(parsed.data.entryId, parsed.data.status);
  return NextResponse.json({ ok: true });
}
