import { NextResponse } from "next/server";
import { getHomeDashboard } from "@/db/repositories/dashboard.repo";
import { apiErrorResponse } from "@/lib/api-response";

export async function GET() {
  try {
    return NextResponse.json(await getHomeDashboard());
  } catch (err) {
    return apiErrorResponse(err);
  }
}
