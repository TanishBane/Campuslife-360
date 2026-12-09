import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getInternHubListingById,
  getInternHubListings,
  reportInternshipListing,
} from "@/db/repositories/internhub.repo";
import { apiErrorResponse, BadRequestError, parseJsonBody } from "@/lib/api-response";

export async function GET(request: NextRequest) {
  try {
    const idParam = request.nextUrl.searchParams.get("id");
    if (idParam !== null) {
      const parsedId = Number(idParam);
      if (!Number.isInteger(parsedId) || parsedId <= 0) {
        throw new BadRequestError("Invalid internship listing id.");
      }
      return NextResponse.json(await getInternHubListingById(parsedId));
    }
    return NextResponse.json(await getInternHubListings());
  } catch (err) {
    return apiErrorResponse(err);
  }
}

const reportSchema = z.object({
  listingId: z.number().int().positive(),
  reason: z.string().trim().min(3).max(500),
});

export async function POST(request: NextRequest) {
  try {
    const data = await parseJsonBody(request, reportSchema);
    await reportInternshipListing(data.listingId, data.reason);
    return NextResponse.json(await getInternHubListings());
  } catch (err) {
    return apiErrorResponse(err);
  }
}
