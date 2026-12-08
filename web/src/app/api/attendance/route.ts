import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAttendanceDashboard,
  updateThreshold,
} from "@/db/repositories/attendance.repo";

export async function GET() {
  const data = await getAttendanceDashboard();
  return NextResponse.json(data);
}

const thresholdSchema = z.object({
  threshold: z.number().int().min(50).max(100),
});

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const parsed = thresholdSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  await updateThreshold(parsed.data.threshold);
  return NextResponse.json(await getAttendanceDashboard());
}
