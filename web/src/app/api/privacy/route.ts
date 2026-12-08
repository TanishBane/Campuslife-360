import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteAllUserData,
  exportAllUserData,
  getPrivacyDashboard,
  updateConsent,
  updateRecruiterShare,
} from "@/db/repositories/privacy.repo";
import { parseJsonBody, withApiHandler } from "@/lib/resilience/api-handler";

export const GET = withApiHandler(async (request) => {
  if (request.nextUrl.searchParams.get("export") === "json") {
    const bundle = await exportAllUserData();
    return new NextResponse(JSON.stringify(bundle, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="campuslife360-export.json"',
      },
    });
  }
  return NextResponse.json(await getPrivacyDashboard());
});

const privacyActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggle_consent"),
    domain: z.enum(["location", "finance", "career_sharing"]),
    granted: z.boolean(),
  }),
  z.object({
    action: z.literal("toggle_recruiter_field"),
    shareHeadline: z.boolean().optional(),
    shareSkills: z.boolean().optional(),
    shareProjects: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("delete_all"),
  }),
]);

export const POST = withApiHandler(async (request) => {
  const data = parseJsonBody(privacyActionSchema, await request.json());

  if (data.action === "toggle_consent") {
    await updateConsent(data.domain, data.granted);
  } else if (data.action === "toggle_recruiter_field") {
    await updateRecruiterShare({
      shareHeadline: data.shareHeadline,
      shareSkills: data.shareSkills,
      shareProjects: data.shareProjects,
    });
  } else {
    await deleteAllUserData();
    return NextResponse.json({ deleted: true });
  }

  return NextResponse.json(await getPrivacyDashboard());
});
