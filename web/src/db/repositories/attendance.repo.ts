import { desc, eq, lt } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import {
  attendanceAuditLog,
  attendanceEntries,
  consentRecords,
  locationSignals,
  studentSettings,
  subjects,
  timetableSlots,
} from "@/db/schema.sqlite";
import { seedDemoData } from "@/db/seed";
import { NotFoundError, UnprocessableError } from "@/lib/api-response";
import {
  aggregateSubjectAttendance,
  computeOverallAttendance,
  type EntryStatus,
  type OverallAttendanceSummary,
  type SubjectAttendanceSummary,
} from "@/lib/domain/attendance-math";
import { isTimeInWindow, isWithinCampusGeofence } from "@/lib/domain/geofence";

export interface PendingReviewItem {
  entryId: number;
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  room: string;
  source: "geofence" | "manual" | "demo";
  status: EntryStatus;
}

export interface TimetableSlotView {
  id: number;
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  weekday: number;
  startTime: string;
  endTime: string;
  room: string;
}

export interface AttendanceDashboardData {
  threshold: number;
  campusLat: number;
  campusLng: number;
  campusRadiusMeters: number;
  simulateCampusPresence: boolean;
  locationConsentGranted: boolean;
  overall: OverallAttendanceSummary;
  subjects: SubjectAttendanceSummary[];
  todaySlots: TimetableSlotView[];
  pendingReviews: PendingReviewItem[];
}

export async function getAttendanceDashboard(): Promise<AttendanceDashboardData> {
  await ensureDbReady();
  await seedDemoData(false);
  await db.delete(locationSignals).where(lt(locationSignals.expiresAt, new Date().toISOString()));

  const [settingsRow] = await db.select().from(studentSettings).where(eq(studentSettings.id, 1));
  const [locConsent] = await db
    .select()
    .from(consentRecords)
    .where(eq(consentRecords.domain, "location"));

  const threshold = settingsRow?.attendanceThreshold ?? 75;
  const subjectRows = await db.select().from(subjects);
  const entryRows = await db.select().from(attendanceEntries);
  const slotRows = await db.select().from(timetableSlots);

  const subjectMap = new Map(subjectRows.map((s) => [s.id, s]));
  const slotMap = new Map(slotRows.map((sl) => [sl.id, sl]));

  const summaries = subjectRows.map((sub) =>
    aggregateSubjectAttendance(
      {
        id: sub.id,
        code: sub.code,
        name: sub.name,
        faculty: sub.faculty,
        initialConducted: sub.initialConducted,
        initialAttended: sub.initialAttended,
      },
      entryRows.map((e) => ({ subjectId: e.subjectId, status: e.status as EntryStatus })),
      threshold
    )
  );

  const overall = computeOverallAttendance(summaries, threshold);

  const now = new Date();
  const offset = settingsRow?.demoDayOffset ?? 0;
  now.setDate(now.getDate() + offset);
  const rawDay = ((now.getDay() + 6) % 7) + 1;
  const effectiveWeekday = rawDay > 5 ? 1 : rawDay;

  const todaySlots: TimetableSlotView[] = slotRows
    .filter((sl) => sl.weekday === effectiveWeekday)
    .map((sl) => {
      const sub = subjectMap.get(sl.subjectId);
      return {
        id: sl.id,
        subjectId: sl.subjectId,
        subjectCode: sub?.code ?? "SUB",
        subjectName: sub?.name ?? "Unknown Subject",
        weekday: sl.weekday,
        startTime: sl.startTime,
        endTime: sl.endTime,
        room: sl.room,
      };
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const pendingReviews: PendingReviewItem[] = entryRows
    .filter((e) => e.status === "suggested")
    .map((e) => {
      const sub = subjectMap.get(e.subjectId);
      const sl = e.slotId ? slotMap.get(e.slotId) : undefined;
      return {
        entryId: e.id,
        subjectId: e.subjectId,
        subjectCode: sub?.code ?? "SUB",
        subjectName: sub?.name ?? "Class Session",
        sessionDate: e.sessionDate,
        startTime: sl?.startTime ?? "09:00",
        endTime: sl?.endTime ?? "10:00",
        room: sl?.room ?? "Campus",
        source: e.source as "geofence" | "manual" | "demo",
        status: e.status as EntryStatus,
      };
    });

  return {
    threshold,
    campusLat: settingsRow?.campusLat ?? 19.1032,
    campusLng: settingsRow?.campusLng ?? 72.8369,
    campusRadiusMeters: settingsRow?.campusRadiusMeters ?? 250,
    simulateCampusPresence: settingsRow?.simulateCampusPresence ?? false,
    locationConsentGranted: locConsent?.granted ?? false,
    overall,
    subjects: summaries,
    todaySlots,
    pendingReviews,
  };
}

export async function reviewAttendanceEntry(
  entryId: number,
  newStatus: "present" | "absent" | "cancelled"
): Promise<void> {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(attendanceEntries)
    .where(eq(attendanceEntries.id, entryId));
  if (!existing) throw new NotFoundError("Attendance entry not found");
  if (existing.status === newStatus) return;

  const nowIso = new Date().toISOString();
  await db
    .update(attendanceEntries)
    .set({ status: newStatus, reviewedAt: nowIso })
    .where(eq(attendanceEntries.id, entryId));

  await db.insert(attendanceAuditLog).values({
    entryId,
    previousStatus: existing.status,
    newStatus,
    changedAt: nowIso,
  });
}

export async function setLocationConsent(granted: boolean): Promise<void> {
  await ensureDbReady();
  const nowIso = new Date().toISOString();
  const existing = await db
    .select()
    .from(consentRecords)
    .where(eq(consentRecords.domain, "location"));

  if (existing.length > 0) {
    await db
      .update(consentRecords)
      .set({ granted, updatedAt: nowIso })
      .where(eq(consentRecords.domain, "location"));
  } else {
    await db.insert(consentRecords).values({
      domain: "location",
      granted,
      retentionSummary:
        "Foreground-only while app is open. Stores boolean campus proximity for 24 hours; never raw GPS trails.",
      updatedAt: nowIso,
    });
  }
}

export async function createLocationOrManualSuggestions(params: {
  mode: "geofence" | "manual";
  lat?: number;
  lng?: number;
}): Promise<{ created: number; withinGeofence: boolean; distanceMeters?: number }> {
  await ensureDbReady();
  await db.delete(locationSignals).where(lt(locationSignals.expiresAt, new Date().toISOString()));
  const [settingsRow] = await db.select().from(studentSettings).where(eq(studentSettings.id, 1));
  const [locConsent] = await db
    .select()
    .from(consentRecords)
    .where(eq(consentRecords.domain, "location"));

  let withinGeofence = false;
  let distanceMeters: number | undefined;

  if (params.mode === "geofence") {
    if (settingsRow?.simulateCampusPresence) {
      withinGeofence = true;
      distanceMeters = 0;
    } else if (!locConsent?.granted) {
      throw new UnprocessableError(
        "Location consent or campus presence simulation is required for geofence suggestions.",
        "CONSENT_REQUIRED"
      );
    } else if (params.lat !== undefined && params.lng !== undefined) {
      const check = isWithinCampusGeofence(
        params.lat,
        params.lng,
        settingsRow?.campusLat ?? 19.1032,
        settingsRow?.campusLng ?? 72.8369,
        settingsRow?.campusRadiusMeters ?? 250
      );
      withinGeofence = check.within;
      distanceMeters = check.distanceMeters;
    } else {
      throw new UnprocessableError(
        "Current coordinates (lat, lng) are required when campus presence simulation is off.",
        "COORDINATES_REQUIRED"
      );
    }

    const now = new Date();
    const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    await db.insert(locationSignals).values({
      withinGeofence,
      capturedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    });

    if (!withinGeofence) {
      return { created: 0, withinGeofence: false, distanceMeters };
    }
  }

  const now = new Date();
  now.setDate(now.getDate() + (settingsRow?.demoDayOffset ?? 0));
  const todayStr = now.toISOString().slice(0, 10);
  const rawDay = ((now.getDay() + 6) % 7) + 1;
  const effectiveWeekday = rawDay > 5 ? 1 : rawDay;
  const currentHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const slots = await db
    .select()
    .from(timetableSlots)
    .where(eq(timetableSlots.weekday, effectiveWeekday));
  const existingToday = await db
    .select()
    .from(attendanceEntries)
    .where(eq(attendanceEntries.sessionDate, todayStr));
  const existingSlotIds = new Set(existingToday.map((e) => e.slotId));

  let created = 0;
  for (const slot of slots) {
    if (existingSlotIds.has(slot.id)) continue;
    // In live GPS mode (not simulated demo), respect scheduled class window
    if (
      params.mode === "geofence" &&
      !settingsRow?.simulateCampusPresence &&
      !isTimeInWindow(currentHHMM, slot.startTime, slot.endTime, 30)
    ) {
      continue;
    }
    await db.insert(attendanceEntries).values({
      subjectId: slot.subjectId,
      slotId: slot.id,
      sessionDate: todayStr,
      status: "suggested",
      source: params.mode === "geofence" ? "geofence" : "manual",
      isDemo: false,
    });
    created += 1;
  }

  return { created, withinGeofence, distanceMeters };
}

export async function getFullTimetable(): Promise<TimetableSlotView[]> {
  await ensureDbReady();
  await seedDemoData(false);
  const subjectRows = await db.select().from(subjects);
  const slotRows = await db.select().from(timetableSlots);
  const subjectMap = new Map(subjectRows.map((s) => [s.id, s]));

  return slotRows
    .map((sl) => ({
      id: sl.id,
      subjectId: sl.subjectId,
      subjectCode: subjectMap.get(sl.subjectId)?.code ?? "SUB",
      subjectName: subjectMap.get(sl.subjectId)?.name ?? "Subject",
      weekday: sl.weekday,
      startTime: sl.startTime,
      endTime: sl.endTime,
      room: sl.room,
    }))
    .sort((a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime));
}

export async function saveConfirmedTimetable(
  draftSlots: Array<{
    subjectCode: string;
    subjectName: string;
    weekday: number;
    startTime: string;
    endTime: string;
    room: string;
  }>
): Promise<TimetableSlotView[]> {
  await ensureDbReady();
  const existingSubjects = await db.select().from(subjects);
  const byName = new Map(existingSubjects.map((s) => [s.name.toLowerCase().trim(), s.id]));

  await db.transaction(async (tx) => {
    await tx.delete(timetableSlots);

    for (const item of draftSlots) {
      let subjectId = byName.get(item.subjectName.toLowerCase().trim());
      if (!subjectId) {
        const [inserted] = await tx
          .insert(subjects)
          .values({
            code: item.subjectCode.toUpperCase(),
            name: item.subjectName.trim(),
            faculty: "Faculty",
            initialConducted: 0,
            initialAttended: 0,
            isDemo: false,
          })
          .returning();
        subjectId = inserted.id;
        byName.set(item.subjectName.toLowerCase().trim(), subjectId);
      }

      await tx.insert(timetableSlots).values({
        subjectId,
        weekday: item.weekday,
        startTime: item.startTime,
        endTime: item.endTime,
        room: item.room,
        isDemo: false,
      });
    }
  });

  return getFullTimetable();
}

export async function getAttendanceHistory() {
  await ensureDbReady();
  await seedDemoData(false);
  const subjectRows = await db.select().from(subjects);
  const entryRows = await db
    .select()
    .from(attendanceEntries)
    .orderBy(desc(attendanceEntries.sessionDate), desc(attendanceEntries.id));
  const logRows = await db
    .select()
    .from(attendanceAuditLog)
    .orderBy(desc(attendanceAuditLog.id));

  const subjectMap = new Map(subjectRows.map((s) => [s.id, s]));
  const latestLogByEntry = new Map<number, { previousStatus: string; changedAt: string }>();
  for (const log of logRows) {
    if (!latestLogByEntry.has(log.entryId)) {
      latestLogByEntry.set(log.entryId, {
        previousStatus: log.previousStatus,
        changedAt: log.changedAt,
      });
    }
  }

  return entryRows.map((e) => ({
    id: e.id,
    subjectId: e.subjectId,
    subjectCode: subjectMap.get(e.subjectId)?.code ?? "SUB",
    subjectName: subjectMap.get(e.subjectId)?.name ?? "Subject",
    sessionDate: e.sessionDate,
    status: e.status as EntryStatus,
    source: e.source,
    reviewedAt: e.reviewedAt,
    canUndoTo: latestLogByEntry.get(e.id)?.previousStatus ?? null,
  }));
}

export async function undoLastEntryChange(entryId: number): Promise<void> {
  await ensureDbReady();
  const [entry] = await db
    .select()
    .from(attendanceEntries)
    .where(eq(attendanceEntries.id, entryId));
  if (!entry) throw new NotFoundError("Attendance entry not found");

  const logs = await db
    .select()
    .from(attendanceAuditLog)
    .where(eq(attendanceAuditLog.entryId, entryId))
    .orderBy(desc(attendanceAuditLog.id));

  if (logs.length === 0) {
    throw new UnprocessableError("No audit history to undo", "NO_AUDIT_HISTORY");
  }
  const latest = logs[0];
  await db
    .update(attendanceEntries)
    .set({
      status: latest.previousStatus as EntryStatus,
      reviewedAt: latest.previousStatus === "suggested" ? null : new Date().toISOString(),
    })
    .where(eq(attendanceEntries.id, entryId));

  await db.delete(attendanceAuditLog).where(eq(attendanceAuditLog.id, latest.id));
}

export async function updateThreshold(threshold: number): Promise<void> {
  await ensureDbReady();
  const safeThreshold = Math.max(50, Math.min(100, Math.round(threshold)));
  const existing = await db.select().from(studentSettings).where(eq(studentSettings.id, 1));
  if (existing.length === 0) {
    await db.insert(studentSettings).values({
      id: 1,
      attendanceThreshold: safeThreshold,
    });
    return;
  }
  await db
    .update(studentSettings)
    .set({ attendanceThreshold: safeThreshold })
    .where(eq(studentSettings.id, 1));
}
