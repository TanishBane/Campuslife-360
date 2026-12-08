import { NextResponse } from "next/server";
import { z } from "zod";
import {
  advanceDemoDay,
  getDemoState,
  reloadDemoSeed,
  toggleSimulatePresence,
  wipeAllDemoData,
} from "@/db/repositories/demo.repo";
import { parseJsonBody, withApiHandler } from "@/lib/resilience/api-handler";

const demoActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("seed") }),
  z.object({ action: z.literal("reset") }),
  z.object({ action: z.literal("advance_day") }),
  z.object({ action: z.literal("toggle_presence"), enabled: z.boolean() }),
]);

export const GET = withApiHandler(async () => {
  return NextResponse.json(await getDemoState());
});

export const POST = withApiHandler(async (request) => {
  const data = parseJsonBody(demoActionSchema, await request.json());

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
});
