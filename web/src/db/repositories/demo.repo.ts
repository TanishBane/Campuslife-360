import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "../index";
import {
  attendanceEntries,
  locationSignals,
  studentSettings,
  subjects,
  timetableSlots,
} from "../schema.sqlite";
import { resetAllData, seedDemoData } from "../seed";

export interface DemoState {
  studentName: string;
  collegeName: string;
  simulateCampusPresence: boolean;
  demoDayOffset: number;
  subjectCount: number;
  pendingReviewCount: number;
}

export async function getDemoState(): Promise<DemoState> {
  await ensureDbReady();
  await seedDemoData(false);

  const [settings] = await db.select().from(studentSettings).where(eq(studentSettings.id, 1));
  const allSubjects = await db.select().from(subjects);
  const pending = await db
    .select()
    .from(attendanceEntries)
    .where(eq(attendanceEntries.status, "suggested"));

  return {
    studentName: settings?.studentName ?? "Tanish Sharma (Demo)",
    collegeName: settings?.collegeName ?? "NM College, Mumbai",
    simulateCampusPresence: settings?.simulateCampusPresence ?? false,
    demoDayOffset: settings?.demoDayOffset ?? 0,
    subjectCount: allSubjects.length,
    pendingReviewCount: pending.length,
  };
}

export async function toggleSimulatePresence(enabled: boolean): Promise<DemoState> {
  await ensureDbReady();
  const [existing] = await db.select().from(studentSettings).where(eq(studentSettings.id, 1));
  if (!existing) {
    await db.insert(studentSettings).values({
      id: 1,
      studentName: "Student",
      collegeName: "NM College, Vile Parle, Mumbai",
      simulateCampusPresence: enabled,
    });
  } else {
    await db
      .update(studentSettings)
      .set({ simulateCampusPresence: enabled })
      .where(eq(studentSettings.id, 1));
  }

  if (enabled) {
    const now = new Date();
    const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    await db.insert(locationSignals).values({
      withinGeofence: true,
      capturedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    });
  }

  return getDemoState();
}

export async function advanceDemoDay(): Promise<DemoState> {
  await ensureDbReady();
  const [settings] = await db.select().from(studentSettings).where(eq(studentSettings.id, 1));
  const nextOffset = (settings?.demoDayOffset ?? 0) + 1;

  if (!settings) {
    await db.insert(studentSettings).values({
      id: 1,
      studentName: "Student",
      collegeName: "NM College, Vile Parle, Mumbai",
      demoDayOffset: nextOffset,
    });
  } else {
    await db
      .update(studentSettings)
      .set({ demoDayOffset: nextOffset })
      .where(eq(studentSettings.id, 1));
  }

  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + nextOffset);
  const dateStr = targetDate.toISOString().slice(0, 10);
  const weekday = ((targetDate.getDay() + 6) % 7) + 1; // 1=Mon .. 7=Sun
  const effectiveWeekday = weekday > 5 ? 1 : weekday;

  const daySlots = await db
    .select()
    .from(timetableSlots)
    .where(eq(timetableSlots.weekday, effectiveWeekday));
  const existingForDate = await db
    .select()
    .from(attendanceEntries)
    .where(eq(attendanceEntries.sessionDate, dateStr));
  const existingSlotIds = new Set(existingForDate.map((e) => e.slotId));

  const source = settings?.simulateCampusPresence ? "geofence" : "demo";
  for (const slot of daySlots) {
    if (existingSlotIds.has(slot.id)) continue;
    await db.insert(attendanceEntries).values({
      subjectId: slot.subjectId,
      slotId: slot.id,
      sessionDate: dateStr,
      status: "suggested",
      source,
      isDemo: true,
    });
  }

  return getDemoState();
}

export async function reloadDemoSeed(): Promise<DemoState> {
  await seedDemoData(true);
  return getDemoState();
}

export async function wipeAllDemoData(): Promise<DemoState> {
  await resetAllData();
  await db.insert(studentSettings).values({
    id: 1,
    studentName: "Student",
    collegeName: "NM College, Vile Parle, Mumbai",
    attendanceThreshold: 75,
    campusLat: 19.1032,
    campusLng: 72.8369,
    campusRadiusMeters: 250,
    simulateCampusPresence: false,
    demoDayOffset: 0,
  });
  return {
    studentName: "Student",
    collegeName: "NM College, Vile Parle, Mumbai",
    simulateCampusPresence: false,
    demoDayOffset: 0,
    subjectCount: 0,
    pendingReviewCount: 0,
  };
}
