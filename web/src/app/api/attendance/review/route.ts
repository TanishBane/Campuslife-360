import { NextResponse } from "next/server";
import { z } from "zod";
import { reviewAttendanceEntry } from "@/db/repositories/attendance.repo";
import { parseJsonBody, withApiHandler } from "@/lib/resilience/api-handler";

const reviewSchema = z.object({
  entryId: z.number().int().positive(),
  status: z.enum(["present", "absent", "cancelled"]),
});

export const POST = withApiHandler(async (request) => {
  const data = parseJsonBody(reviewSchema, await request.json());
  await reviewAttendanceEntry(data.entryId, data.status);
  return NextResponse.json({ ok: true });
});
