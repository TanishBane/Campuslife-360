import { NextResponse } from "next/server";
import { z } from "zod";
import { getInternHubListings, reportInternshipListing } from "@/db/repositories/internhub.repo";
import { parseJsonBody, withApiHandler } from "@/lib/resilience/api-handler";

export const GET = withApiHandler(async () => {
  return NextResponse.json(await getInternHubListings());
});

const reportSchema = z.object({
  listingId: z.number().int().positive(),
  reason: z.string().min(3),
});

export const POST = withApiHandler(async (request) => {
  const data = parseJsonBody(reportSchema, await request.json());
  await reportInternshipListing(data.listingId, data.reason);
  return NextResponse.json(await getInternHubListings());
});
