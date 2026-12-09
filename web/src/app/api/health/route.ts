import { NextResponse } from "next/server";
import { ensureDbReady } from "@/db";
import { apiErrorResponse } from "@/lib/api-response";

export async function GET() {
  try {
    await ensureDbReady();
    return NextResponse.json({
      status: "ok",
      service: "campuslife360-web",
      db: "sqlite",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
