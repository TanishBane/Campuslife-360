import { NextResponse } from "next/server";
import { ensureDbReady } from "@/db";

export async function GET() {
  await ensureDbReady();
  return NextResponse.json({
    status: "ok",
    service: "campuslife360-web",
    db: "sqlite",
    timestamp: new Date().toISOString(),
  });
}
