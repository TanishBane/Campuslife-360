import { NextRequest, NextResponse } from "next/server";
import { getInternHubListingById } from "@/db/repositories/internhub.repo";
import { apiErrorResponse, BadRequestError } from "@/lib/api-response";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const listingId = Number(id);
    if (!Number.isInteger(listingId) || listingId <= 0) {
      throw new BadRequestError("Invalid internship listing id.");
    }
    return NextResponse.json(await getInternHubListingById(listingId));
  } catch (err) {
    return apiErrorResponse(err);
  }
}
