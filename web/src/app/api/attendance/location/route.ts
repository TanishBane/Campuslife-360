import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createLocationOrManualSuggestions,
  setLocationConsent,
} from "@/db/repositories/attendance.repo";
import { apiErrorResponse, parseJsonBody } from "@/lib/api-response";

const locationActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("consent"), granted: z.boolean() }),
  z.object({
    action: z.literal("suggest"),
    mode: z.enum(["geofence", "manual"]),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  }),
]);

export async function POST(request: NextRequest) {
  try {
    const data = await parseJsonBody(request, locationActionSchema);

    if (data.action === "consent") {
      await setLocationConsent(data.granted);
      return NextResponse.json({ ok: true, granted: data.granted });
    }

    const result = await createLocationOrManualSuggestions({
      mode: data.mode,
      lat: data.lat,
      lng: data.lng,
    });
    return NextResponse.json(result);
  } catch (err) {
    return apiErrorResponse(err);
  }
}
