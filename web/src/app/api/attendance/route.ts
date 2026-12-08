import { NextResponse } from "next/server";
import { z } from "zod";
import { getAttendanceDashboard, updateThreshold } from "@/db/repositories/attendance.repo";
import { parseJsonBody, withApiHandler } from "@/lib/resilience/api-handler";

export const GET = withApiHandler(async () => {
  return NextResponse.json(await getAttendanceDashboard());
});

const thresholdSchema = z.object({
  threshold: z.number().int().min(50).max(100),
});

export const PATCH = withApiHandler(async (request) => {
  const { threshold } = parseJsonBody(thresholdSchema, await request.json());
  await updateThreshold(threshold);
  return NextResponse.json(await getAttendanceDashboard());
});
