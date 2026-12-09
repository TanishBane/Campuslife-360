import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getSettingsDashboard,
  updateSettingsDashboard,
} from "@/db/repositories/settings.repo";
import { apiErrorResponse, parseJsonBody } from "@/lib/api-response";

export async function GET() {
  try {
    return NextResponse.json(await getSettingsDashboard());
  } catch (err) {
    return apiErrorResponse(err);
  }
}

const settingsPatchSchema = z.object({
  profile: z
    .object({
      studentName: z.string().trim().min(1).max(80).optional(),
      collegeName: z.string().trim().min(1).max(120).optional(),
      branch: z.string().trim().min(1).max(100).optional(),
      semester: z.string().trim().min(1).max(60).optional(),
    })
    .optional(),
  attendance: z
    .object({
      threshold: z.number().int().min(50).max(100).optional(),
      campusRadiusMeters: z.number().int().min(50).max(2000).optional(),
      simulateCampusPresence: z.boolean().optional(),
    })
    .optional(),
  locationConsent: z.boolean().optional(),
  finance: z
    .object({
      monthlyAllowanceInr: z.number().finite().nonnegative().max(10_000_000),
      fixedCostsInr: z.number().finite().nonnegative().max(10_000_000),
      savingsGoalInr: z.number().finite().nonnegative().max(10_000_000),
    })
    .optional(),
  career: z
    .object({
      headline: z.string().trim().min(2).max(160).optional(),
      skills: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
      interests: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    })
    .optional(),
  notifications: z
    .object({
      attendanceRisk: z.boolean().optional(),
      eodReview: z.boolean().optional(),
      budgetNudges: z.boolean().optional(),
      splitReminders: z.boolean().optional(),
    })
    .optional(),
  recruiterShare: z
    .object({
      shareHeadline: z.boolean().optional(),
      shareSkills: z.boolean().optional(),
      shareProjects: z.boolean().optional(),
    })
    .optional(),
});

export async function PATCH(request: NextRequest) {
  try {
    const patch = await parseJsonBody(request, settingsPatchSchema);
    return NextResponse.json(await updateSettingsDashboard(patch));
  } catch (err) {
    return apiErrorResponse(err);
  }
}
