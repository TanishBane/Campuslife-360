import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  advanceDemoDay,
  getDemoState,
  reloadDemoSeed,
  toggleSimulatePresence,
  wipeAllDemoData,
} from "@/db/repositories/demo.repo";

const demoActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("seed") }),
  z.object({ action: z.literal("reset") }),
  z.object({ action: z.literal("advance_day") }),
  z.object({ action: z.literal("toggle_presence"), enabled: z.boolean() }),
]);

export async function GET() {
  const state = await getDemoState();
  return NextResponse.json(state);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = demoActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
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
}
