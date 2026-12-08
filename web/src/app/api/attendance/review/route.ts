import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { reviewAttendanceEntry } from "@/db/repositories/attendance.repo";
import { apiErrorResponse, parseJsonBody } from "@/lib/api-response";

const reviewSchema = z.object({
  entryId: z.number().int().positive(),
  status: z.enum(["present", "absent", "cancelled"]),
});

export async function POST(request: NextRequest) {
  try {
    const data = await parseJsonBody(request, reviewSchema);
    await reviewAttendanceEntry(data.entryId, data.status);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
