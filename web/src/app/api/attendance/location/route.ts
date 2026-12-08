import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createLocationOrManualSuggestions,
  setLocationConsent,
} from "@/db/repositories/attendance.repo";

const locationActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("consent"), granted: z.boolean() }),
  z.object({
    action: z.literal("suggest"),
    mode: z.enum(["geofence", "manual"]),
    lat: z.number().optional(),
    lng: z.number().optional(),
  }),
]);

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = locationActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.action === "consent") {
    await setLocationConsent(parsed.data.granted);
    return NextResponse.json({ ok: true, granted: parsed.data.granted });
  }

  try {
    const result = await createLocationOrManualSuggestions({
      mode: parsed.data.mode,
      lat: parsed.data.lat,
      lng: parsed.data.lng,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to prepare suggestions" },
      { status: 400 }
    );
  }
}
