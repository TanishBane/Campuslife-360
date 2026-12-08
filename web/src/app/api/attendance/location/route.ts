import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createLocationOrManualSuggestions,
  setLocationConsent,
} from "@/db/repositories/attendance.repo";
import { HttpError, parseJsonBody, withApiHandler } from "@/lib/resilience/api-handler";

const locationActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("consent"), granted: z.boolean() }),
  z.object({
    action: z.literal("suggest"),
    mode: z.enum(["geofence", "manual"]),
    lat: z.number().optional(),
    lng: z.number().optional(),
  }),
]);

export const POST = withApiHandler(async (request) => {
  const data = parseJsonBody(locationActionSchema, await request.json());

  if (data.action === "consent") {
    await setLocationConsent(data.granted);
    return NextResponse.json({ ok: true, granted: data.granted });
  }

  try {
    const result = await createLocationOrManualSuggestions({
      mode: data.mode,
      lat: data.lat,
      lng: data.lng,
    });
    return NextResponse.json(result);
  } catch (err) {
    throw new HttpError(
      400,
      err instanceof Error ? err.message : "Failed to prepare suggestions",
      "suggestion_failed"
    );
  }
});
