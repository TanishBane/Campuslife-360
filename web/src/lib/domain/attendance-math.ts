export type AttendanceStatusBand = "no_data" | "safe" | "watch" | "danger";

export type EntryStatus = "suggested" | "present" | "absent" | "cancelled";

export interface SubjectBase {
  id: number;
  code: string;
  name: string;
  faculty: string;
  initialConducted: number;
  initialAttended: number;
}

export interface ReviewedEntry {
  subjectId: number;
  status: EntryStatus;
}

export interface SubjectAttendanceSummary {
  subjectId: number;
  code: string;
  name: string;
  faculty: string;
  conducted: number;
  attended: number;
  percentage: number | null;
  status: AttendanceStatusBand;
  canMiss: number;
  mustAttend: number | null;
}

export interface OverallAttendanceSummary {
  conducted: number;
  attended: number;
  percentage: number | null;
  status: AttendanceStatusBand;
}

export interface LeaveSimulationSubjectResult {
  subjectId: number;
  code: string;
  name: string;
  plannedMissed: number;
  beforePct: number | null;
  afterPct: number | null;
  beforeStatus: AttendanceStatusBand;
  afterStatus: AttendanceStatusBand;
}

export interface LeaveSimulationResult {
  threshold: number;
  totalPlannedMissed: number;
  overallBeforePct: number | null;
  overallAfterPct: number | null;
  overallBeforeStatus: AttendanceStatusBand;
  overallAfterStatus: AttendanceStatusBand;
  subjects: LeaveSimulationSubjectResult[];
  verdict: string;
}

export function computeAttendancePct(attended: number, conducted: number): number | null {
  if (conducted <= 0) return null;
  const safeAttended = Math.max(0, Math.min(attended, conducted));
  return (safeAttended / conducted) * 100;
}

export function computeProjectedPct(
  attended: number,
  conducted: number,
  plannedMissed: number
): number | null {
  const safePlanned = Math.max(0, plannedMissed);
  const nextConducted = conducted + safePlanned;
  if (nextConducted <= 0) return null;
  const safeAttended = Math.max(0, Math.min(attended, conducted));
  return (safeAttended / nextConducted) * 100;
}

export function classifyAttendanceStatus(
  percentage: number | null,
  threshold = 75
): AttendanceStatusBand {
  if (percentage === null) return "no_data";
  if (percentage < threshold) return "danger";
  if (percentage < threshold + 5) return "watch";
  return "safe";
}

export function computeCanStillMiss(
  attended: number,
  conducted: number,
  threshold = 75
): number {
  if (conducted <= 0 || threshold <= 0) return 0;
  const safeAttended = Math.max(0, Math.min(attended, conducted));
  const current = computeAttendancePct(safeAttended, conducted);
  if (current === null || current < threshold) return 0;
  const raw = Math.floor((100 * safeAttended - threshold * conducted) / threshold);
  return Math.max(0, raw);
}

export function computeMustAttendToRecover(
  attended: number,
  conducted: number,
  threshold = 75
): number | null {
  if (conducted <= 0) return 0;
  const safeAttended = Math.max(0, Math.min(attended, conducted));
  const current = computeAttendancePct(safeAttended, conducted);
  if (current === null || current >= threshold) return 0;
  if (threshold >= 100) return null;
  const raw = Math.ceil((threshold * conducted - 100 * safeAttended) / (100 - threshold));
  return Math.max(0, raw);
}

export function aggregateSubjectAttendance(
  subject: SubjectBase,
  entries: ReviewedEntry[],
  threshold = 75
): SubjectAttendanceSummary {
  let conducted = Math.max(0, subject.initialConducted);
  let attended = Math.max(0, Math.min(subject.initialAttended, conducted));

  for (const entry of entries) {
    if (entry.subjectId !== subject.id) continue;
    // Only reviewed 'present' or 'absent' entries update attendance records.
    // 'suggested' and 'cancelled' do not change conducted or attended.
    if (entry.status === "present") {
      conducted += 1;
      attended += 1;
    } else if (entry.status === "absent") {
      conducted += 1;
    }
  }

  const percentage = computeAttendancePct(attended, conducted);
  return {
    subjectId: subject.id,
    code: subject.code,
    name: subject.name,
    faculty: subject.faculty,
    conducted,
    attended,
    percentage,
    status: classifyAttendanceStatus(percentage, threshold),
    canMiss: computeCanStillMiss(attended, conducted, threshold),
    mustAttend: computeMustAttendToRecover(attended, conducted, threshold),
  };
}

export function computeOverallAttendance(
  summaries: SubjectAttendanceSummary[],
  threshold = 75
): OverallAttendanceSummary {
  const conducted = summaries.reduce((acc, s) => acc + s.conducted, 0);
  const attended = summaries.reduce((acc, s) => acc + s.attended, 0);
  const percentage = computeAttendancePct(attended, conducted);
  return {
    conducted,
    attended,
    percentage,
    status: classifyAttendanceStatus(percentage, threshold),
  };
}

export function simulateLeaveImpact(
  summaries: SubjectAttendanceSummary[],
  plannedMissedBySubjectId: Record<number, number>,
  threshold = 75
): LeaveSimulationResult {
  let totalConducted = 0;
  let totalAttended = 0;
  let totalPlannedMissed = 0;

  const subjectResults: LeaveSimulationSubjectResult[] = summaries.map((s) => {
    const planned = Math.max(0, Math.floor(plannedMissedBySubjectId[s.subjectId] ?? 0));
    totalConducted += s.conducted;
    totalAttended += s.attended;
    totalPlannedMissed += planned;

    const afterPct = computeProjectedPct(s.attended, s.conducted, planned);
    return {
      subjectId: s.subjectId,
      code: s.code,
      name: s.name,
      plannedMissed: planned,
      beforePct: s.percentage,
      afterPct,
      beforeStatus: s.status,
      afterStatus: classifyAttendanceStatus(afterPct, threshold),
    };
  });

  const overallBeforePct = computeAttendancePct(totalAttended, totalConducted);
  const overallAfterPct = computeProjectedPct(totalAttended, totalConducted, totalPlannedMissed);

  const droppedSubjects = subjectResults.filter(
    (r) => r.plannedMissed > 0 && r.afterPct !== null && r.afterPct < threshold
  );

  let verdict = `You'd stay above ${threshold}% across all simulated classes.`;
  if (totalPlannedMissed === 0) {
    verdict = "Select one lecture, subjects, or a full day to preview leave impact.";
  } else if (droppedSubjects.length > 0) {
    const worst = droppedSubjects[0];
    verdict = `This drops ${worst.name} to ${worst.afterPct!.toFixed(1)}% (below ${threshold}%).`;
  } else if (overallAfterPct !== null && overallAfterPct < threshold) {
    verdict = `Overall attendance drops to ${overallAfterPct.toFixed(1)}% (below ${threshold}%).`;
  }

  return {
    threshold,
    totalPlannedMissed,
    overallBeforePct,
    overallAfterPct,
    overallBeforeStatus: classifyAttendanceStatus(overallBeforePct, threshold),
    overallAfterStatus: classifyAttendanceStatus(overallAfterPct, threshold),
    subjects: subjectResults,
    verdict,
  };
}
