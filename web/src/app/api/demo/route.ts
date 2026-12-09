import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  advanceDemoDay,
  getDemoState,
  reloadDemoSeed,
  toggleSimulatePresence,
  wipeAllDemoData,
} from "@/db/repositories/demo.repo";
import { apiErrorResponse, parseJsonBody } from "@/lib/api-response";

const demoActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("seed") }),
  z.object({ action: z.literal("reset") }),
  z.object({ action: z.literal("advance_day") }),
  z.object({ action: z.literal("toggle_presence"), enabled: z.boolean() }),
]);

export async function GET() {
  try {
    const state = await getDemoState();
    return NextResponse.json(state);
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await parseJsonBody(request, demoActionSchema);

    if (data.action === "seed") {
      return NextResponse.json(await reloadDemoSeed());
    }
    if (data.action === "reset") {
      return NextResponse.json(await wipeAllDemoData());
    }
    if (data.action === "advance_day") {
      return NextResponse.json(await advanceDemoDay());
    }
    return NextResponse.json(await toggleSimulatePresence(data.enabled));
  } catch (err) {
    return apiErrorResponse(err);
  }
}
