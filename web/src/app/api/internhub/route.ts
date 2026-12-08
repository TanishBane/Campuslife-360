import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getInternHubListings,
  reportInternshipListing,
} from "@/db/repositories/internhub.repo";

export async function GET() {
  return NextResponse.json(await getInternHubListings());
}

const reportSchema = z.object({
  listingId: z.number().int().positive(),
  reason: z.string().min(3),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  await reportInternshipListing(parsed.data.listingId, parsed.data.reason);
  return NextResponse.json(await getInternHubListings());
}
