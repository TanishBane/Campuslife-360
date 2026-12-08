const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

export function isWithinCampusGeofence(
  lat: number,
  lng: number,
  campusLat: number,
  campusLng: number,
  radiusMeters: number
): { within: boolean; distanceMeters: number } {
  const distanceMeters = Math.round(haversineMeters(lat, lng, campusLat, campusLng));
  return {
    within: distanceMeters <= radiusMeters,
    distanceMeters,
  };
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function isTimeInWindow(
  currentHHMM: string,
  startHHMM: string,
  endHHMM: string,
  bufferMinutes = 15
): boolean {
  const cur = parseMinutes(currentHHMM);
  const start = parseMinutes(startHHMM) - bufferMinutes;
  const end = parseMinutes(endHHMM) + bufferMinutes;
  return cur >= start && cur <= end;
}
