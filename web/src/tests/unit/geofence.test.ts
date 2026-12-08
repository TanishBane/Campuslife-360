import { describe, expect, it } from "vitest";
import { isTimeInWindow, isWithinCampusGeofence } from "@/lib/domain/geofence";

describe("geofence", () => {
  it("detects point inside NM College campus geofence", () => {
    const res = isWithinCampusGeofence(19.1035, 72.8371, 19.1032, 72.8369, 250);
    expect(res.within).toBe(true);
    expect(res.distanceMeters).toBeLessThan(100);
  });

  it("detects point outside campus geofence", () => {
    // Bandra (~6km away)
    const res = isWithinCampusGeofence(19.0544, 72.8402, 19.1032, 72.8369, 250);
    expect(res.within).toBe(false);
    expect(res.distanceMeters).toBeGreaterThan(4000);
  });

  it("checks scheduled class window with 15-minute buffer", () => {
    expect(isTimeInWindow("08:20", "08:30", "09:30", 15)).toBe(true);
    expect(isTimeInWindow("09:00", "08:30", "09:30", 15)).toBe(true);
    expect(isTimeInWindow("10:00", "08:30", "09:30", 15)).toBe(false);
  });
});
