import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAttendanceDashboard,
  updateThreshold,
} from "@/db/repositories/attendance.repo";
import { apiErrorResponse, parseJsonBody } from "@/lib/api-response";

export async function GET() {
  try {
    const data = await getAttendanceDashboard();
    return NextResponse.json(data);
  } catch (err) {
    return apiErrorResponse(err);
  }
}

const thresholdSchema = z.object({
  threshold: z.number().int().min(50).max(100),
});

export async function PATCH(request: NextRequest) {
  try {
    const data = await parseJsonBody(request, thresholdSchema);
    await updateThreshold(data.threshold);
    return NextResponse.json(await getAttendanceDashboard());
  } catch (err) {
    return apiErrorResponse(err);
  }
}
