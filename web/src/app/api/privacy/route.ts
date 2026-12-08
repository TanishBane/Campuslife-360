import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteAllUserData,
  exportAllUserData,
  getPrivacyDashboard,
  updateConsent,
  updateRecruiterShare,
} from "@/db/repositories/privacy.repo";

export async function GET(request: NextRequest) {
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
}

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

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = privacyActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.action === "toggle_consent") {
    await updateConsent(parsed.data.domain, parsed.data.granted);
  } else if (parsed.data.action === "toggle_recruiter_field") {
    await updateRecruiterShare({
      shareHeadline: parsed.data.shareHeadline,
      shareSkills: parsed.data.shareSkills,
      shareProjects: parsed.data.shareProjects,
    });
  } else {
    await deleteAllUserData();
    return NextResponse.json({ deleted: true });
  }

  return NextResponse.json(await getPrivacyDashboard());
}
