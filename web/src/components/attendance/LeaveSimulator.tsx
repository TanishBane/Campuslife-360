"use client";

import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Calendar,
  Info,
  Minus,
  Plus,
  RotateCcw,
  TrendingDown,
} from "lucide-react";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/shared/Badges";
import type { TimetableSlotView } from "@/db/repositories/attendance.repo";
import {
  computeCanStillMiss,
  computeMustAttendToRecover,
  simulateLeaveImpact,
  type SubjectAttendanceSummary,
} from "@/lib/domain/attendance-math";
import { cn } from "@/lib/utils";

type SimMode = "one_lecture" | "selected_subjects" | "full_day";

export function LeaveSimulator({
  subjects,
  todaySlots,
  threshold,
}: {
  subjects: SubjectAttendanceSummary[];
  todaySlots: TimetableSlotView[];
  threshold: number;
}) {
  const [mode, setMode] = useState<SimMode>("full_day");
  const [singleSubjectId, setSingleSubjectId] = useState<number>(subjects[0]?.subjectId ?? 0);
  const [singleCount, setSingleCount] = useState<number>(1);
  const [selectedCounts, setSelectedCounts] = useState<Record<number, number>>({});

  const effectiveSingleSubjectId = useMemo(() => {
    if (subjects.some((s) => s.subjectId === singleSubjectId)) return singleSubjectId;
    return subjects[0]?.subjectId ?? 0;
  }, [subjects, singleSubjectId]);

  const plannedBySubject = useMemo(() => {
    if (mode === "one_lecture") {
      return effectiveSingleSubjectId ? { [effectiveSingleSubjectId]: singleCount } : {};
    }
    if (mode === "full_day") {
      const map: Record<number, number> = {};
      for (const slot of todaySlots) {
        map[slot.subjectId] = (map[slot.subjectId] ?? 0) + 1;
      }
      if (Object.keys(map).length === 0) {
        for (const s of subjects.slice(0, 3)) {
          map[s.subjectId] = 1;
        }
      }
      return map;
    }
    return selectedCounts;
  }, [mode, effectiveSingleSubjectId, singleCount, todaySlots, subjects, selectedCounts]);

  const result = useMemo(
    () => simulateLeaveImpact(subjects, plannedBySubject, threshold),
    [subjects, plannedBySubject, threshold]
  );

  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [s.subjectId, s])),
    [subjects]
  );

  const overallTotals = useMemo(() => {
    const attended = subjects.reduce((acc, s) => acc + s.attended, 0);
    const conducted = subjects.reduce((acc, s) => acc + s.conducted, 0);
    const nextConducted = conducted + result.totalPlannedMissed;
    return {
      attended,
      conducted,
      nextConducted,
      canMissAfter: computeCanStillMiss(attended, nextConducted, threshold),
      mustAttendAfter: computeMustAttendToRecover(attended, nextConducted, threshold),
    };
  }, [subjects, result.totalPlannedMissed, threshold]);

  const deltaPoints =
    result.overallBeforePct !== null && result.overallAfterPct !== null
      ? result.overallAfterPct - result.overallBeforePct
      : null;

  const atRiskSubjects = result.subjects.filter(
    (s) => s.plannedMissed > 0 && s.afterStatus === "danger"
  );
  const watchSubjects = result.subjects.filter(
    (s) => s.plannedMissed > 0 && s.afterStatus === "watch"
  );
  const isDangerVerdict = result.overallAfterStatus === "danger" || atRiskSubjects.length > 0;

  const applySkipAll = (countPerSubject: number) => {
    const next: Record<number, number> = {};
    for (const s of subjects) {
      next[s.subjectId] = countPerSubject;
    }
    setSelectedCounts(next);
  };

  if (subjects.length === 0) {
    return (
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]">
            <Calculator className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold">Leave-Impact Simulator</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Add subjects in your timetable to forecast upcoming leave impact.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
      aria-labelledby="leave-simulator-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
            <Calculator className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="leave-simulator-heading" className="font-display text-lg font-semibold">
              Leave-Impact Simulator
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Simulate skipping one lecture, taking a full day off, or multiple planned absences
              against <span className="font-semibold tabular-nums">{threshold}%</span>.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Simulation mode"
          className="flex flex-wrap gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1"
        >
          {(
            [
              ["one_lecture", "Single Subject"],
              ["full_day", "Full Day Off"],
              ["selected_subjects", "All / Custom Mix"],
            ] as const
          ).map(([id, label]) => {
            const active = mode === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setMode(id)}
                className={cn(
                  "min-h-10 rounded-md px-3 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]",
                  active
                    ? "bg-[var(--accent-bg)] font-semibold text-[var(--accent-fg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode Controls */}
      {mode === "one_lecture" && (
        <div className="mt-4 grid gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 p-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="sim-subject-select"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Subject to simulate skipping
            </label>
            <select
              id="sim-subject-select"
              value={effectiveSingleSubjectId}
              onChange={(e) => setSingleSubjectId(Number(e.target.value))}
              className="mt-1.5 block min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
            >
              {subjects.map((s) => (
                <option key={s.subjectId} value={s.subjectId}>
                  {s.code} — {s.name} ({s.percentage?.toFixed(1) ?? "0.0"}%)
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="sim-lecture-slider"
                className="font-medium text-[var(--text-secondary)]"
              >
                Planned missed sessions
              </label>
              <span className="font-display font-semibold tabular-nums text-[var(--text-primary)]">
                {singleCount} {singleCount === 1 ? "lecture" : "lectures"}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease simulated missed lectures"
                onClick={() => setSingleCount((c) => Math.max(1, c - 1))}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-sm font-semibold transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                id="sim-lecture-slider"
                type="range"
                min={1}
                max={10}
                value={singleCount}
                onChange={(e) => setSingleCount(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-[var(--accent-bg)]"
              />
              <button
                type="button"
                aria-label="Increase simulated missed lectures"
                onClick={() => setSingleCount((c) => Math.min(10, c + 1))}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-sm font-semibold transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {mode === "selected_subjects" && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--text-secondary)]">
              Adjust planned absences per subject, or apply a preset across all subjects:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => applySkipAll(1)}
                className="inline-flex min-h-9 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-muted)]"
              >
                Skip 1 in all subjects
              </button>
              <button
                type="button"
                onClick={() => applySkipAll(2)}
                className="inline-flex min-h-9 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-muted)]"
              >
                Skip 2 in all subjects
              </button>
              {Object.values(selectedCounts).some((n) => n > 0) && (
                <button
                  type="button"
                  onClick={() => setSelectedCounts({})}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((s) => {
              const count = selectedCounts[s.subjectId] ?? 0;
              return (
                <div
                  key={s.subjectId}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg border bg-[var(--bg-card)] p-3 text-xs transition",
                    count > 0
                      ? "border-[var(--accent-bg)]/60 bg-[var(--accent-soft)]/20"
                      : "border-[var(--border-subtle)]"
                  )}
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[var(--text-primary)]">{s.name}</div>
                    <div className="tabular-nums text-[11px] text-[var(--text-secondary)]">
                      Now: {s.percentage?.toFixed(1) ?? "0.0"}% ({s.attended}/{s.conducted})
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Decrease missed lectures for ${s.name}`}
                      onClick={() =>
                        setSelectedCounts((prev) => ({
                          ...prev,
                          [s.subjectId]: Math.max(0, (prev[s.subjectId] ?? 0) - 1),
                        }))
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] font-semibold transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-5 text-center font-display text-sm font-semibold tabular-nums">
                      {count}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase missed lectures for ${s.name}`}
                      onClick={() =>
                        setSelectedCounts((prev) => ({
                          ...prev,
                          [s.subjectId]: Math.min(15, (prev[s.subjectId] ?? 0) + 1),
                        }))
                      }
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] font-semibold transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {mode === "full_day" && (
        <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {todaySlots.length > 0
                ? `What happens if you take a full day off (${todaySlots.length} scheduled sessions):`
                : "No classes scheduled today — simulating 1 missed session across your top 3 subjects:"}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {todaySlots.length > 0
              ? todaySlots.map((slot) => (
                  <span
                    key={slot.id}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium tabular-nums"
                  >
                    <span className="font-semibold">{slot.subjectCode}</span>
                    <span className="text-[var(--text-secondary)]">{slot.startTime}</span>
                  </span>
                ))
              : subjects.slice(0, 3).map((s) => (
                  <span
                    key={s.subjectId}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium"
                  >
                    {s.code}
                  </span>
                ))}
          </div>
        </div>
      )}

      {/* Verdict + Delta + Risk Warning */}
      <div
        className={cn(
          "mt-5 rounded-lg border p-4",
          isDangerVerdict
            ? "border-rose-500/30 bg-rose-500/8"
            : watchSubjects.length > 0 || result.overallAfterStatus === "watch"
              ? "border-amber-500/30 bg-amber-500/8"
              : "border-emerald-500/30 bg-emerald-500/8"
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Simulated Verdict ·{" "}
                <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                  {result.totalPlannedMissed}
                </span>{" "}
                {result.totalPlannedMissed === 1 ? "session" : "sessions"} missed
              </span>
              {result.overallAfterStatus !== "no_data" && (
                <StatusBadge status={result.overallAfterStatus} />
              )}
            </div>

            <div className="font-display text-base font-semibold text-[var(--text-primary)]">
              {result.verdict}
            </div>

            {isDangerVerdict && (
              <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Risk warning:{" "}
                  {atRiskSubjects.length > 0
                    ? `${atRiskSubjects.length} subject${atRiskSubjects.length > 1 ? "s drop" : " drops"} below ${threshold}%.`
                    : `Overall attendance drops below ${threshold}%.`}
                </span>
              </div>
            )}

            {result.totalPlannedMissed > 0 && result.overallAfterPct !== null && (
              <p className="text-xs tabular-nums text-[var(--text-secondary)]">
                {result.overallAfterPct >= threshold ? (
                  <>
                    Sessions available before {threshold}% threshold:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {overallTotals.canMissAfter}
                    </strong>{" "}
                    overall buffer remaining.
                  </>
                ) : overallTotals.mustAttendAfter === null ? (
                  "Recovery impossible at 100% threshold."
                ) : (
                  <>
                    Recovery required: attend next{" "}
                    <strong className="text-[var(--text-primary)]">
                      {overallTotals.mustAttendAfter}
                    </strong>{" "}
                    session(s) consecutively to return to {threshold}%.
                  </>
                )}
              </p>
            )}
          </div>

          <div className="shrink-0 text-right tabular-nums">
            <div className="text-xs text-[var(--text-secondary)]">Overall Current → Projected</div>
            <div className="mt-0.5 flex items-center justify-end gap-2 font-display text-lg font-semibold">
              <span>{result.overallBeforePct?.toFixed(1) ?? "—"}%</span>
              <ArrowRight className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
              <span>{result.overallAfterPct?.toFixed(1) ?? "—"}%</span>
            </div>
            {deltaPoints !== null && result.totalPlannedMissed > 0 && (
              <div className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                {deltaPoints.toFixed(1)} pp
              </div>
            )}
          </div>
        </div>

        {/* Linear Threshold Bar */}
        {result.overallAfterPct !== null && (
          <div className="mt-4">
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
              {result.overallBeforePct !== null && (
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 rounded-full bg-[var(--text-secondary)]/25"
                  style={{ width: `${Math.min(100, Math.max(0, result.overallBeforePct))}%` }}
                />
              )}
              <div
                aria-hidden="true"
                className={cn(
                  "absolute inset-y-0 left-0 rounded-full transition-all duration-200",
                  result.overallAfterStatus === "danger"
                    ? "bg-rose-500"
                    : result.overallAfterStatus === "watch"
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                )}
                style={{ width: `${Math.min(100, Math.max(0, result.overallAfterPct))}%` }}
              />
              <div
                aria-hidden="true"
                title={`${threshold}% threshold`}
                className="absolute inset-y-0 w-0.5 bg-[var(--text-primary)]"
                style={{ left: `${Math.min(100, Math.max(0, threshold))}%` }}
              />
            </div>
            <div className="mt-1 flex justify-between text-[11px] tabular-nums text-[var(--text-secondary)]">
              <span>0%</span>
              <span>Threshold: {threshold}%</span>
              <span>100%</span>
            </div>
          </div>
        )}
      </div>

      {/* Per-subject breakdown */}
      {result.subjects.some((s) => s.plannedMissed > 0) && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {result.subjects
            .filter((s) => s.plannedMissed > 0)
            .map((s) => {
              const base = subjectById.get(s.subjectId);
              const afterConducted = (base?.conducted ?? 0) + s.plannedMissed;
              const attended = base?.attended ?? 0;
              const afterCanMiss = computeCanStillMiss(attended, afterConducted, threshold);
              const afterMustAttend = computeMustAttendToRecover(
                attended,
                afterConducted,
                threshold
              );
              const subDelta =
                s.beforePct !== null && s.afterPct !== null ? s.afterPct - s.beforePct : null;

              return (
                <div
                  key={s.subjectId}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
                        {s.code} · -{s.plannedMissed}{" "}
                        {s.plannedMissed === 1 ? "session" : "sessions"}
                      </div>
                      <div className="truncate font-display text-sm font-semibold">{s.name}</div>
                    </div>
                    {s.afterStatus !== "no_data" && <StatusBadge status={s.afterStatus} />}
                  </div>

                  <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                    <span className="text-[var(--text-secondary)]">
                      {s.beforePct?.toFixed(1) ?? "—"}% →{" "}
                      <strong className="text-sm text-[var(--text-primary)]">
                        {s.afterPct?.toFixed(1) ?? "—"}%
                      </strong>
                    </span>
                    {subDelta !== null && (
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        {subDelta.toFixed(1)} pp
                      </span>
                    )}
                  </div>

                  <div className="border-t border-[var(--border-subtle)] pt-2 text-[11px] font-medium tabular-nums">
                    {s.afterStatus === "danger" ? (
                      <span className="text-rose-600 dark:text-rose-400">
                        {afterMustAttend === null
                          ? "Recovery impossible at 100%"
                          : `Must attend next ${afterMustAttend} to recover ≥ ${threshold}%`}
                      </span>
                    ) : s.afterStatus === "no_data" ? (
                      <span className="text-[var(--text-secondary)]">No baseline data</span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {afterCanMiss} session{afterCanMiss === 1 ? "" : "s"} available before{" "}
                        {threshold}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* How this calculation works */}
      <details className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/35 px-3.5 py-2.5 text-xs">
        <summary className="flex cursor-pointer items-center gap-2 font-medium text-[var(--text-primary)] select-none">
          <Info className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
          How this calculation works
        </summary>
        <div className="mt-2 space-y-1.5 border-t border-[var(--border-subtle)] pt-2 text-[var(--text-secondary)]">
          <p>
            All projections run deterministically in TypeScript—no estimates or AI guesswork:
          </p>
          <p className="rounded-md bg-[var(--bg-card)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-primary)] tabular-nums">
            projected_% = attended / (conducted + planned_missed) × 100
          </p>
          {overallTotals.conducted > 0 && (
            <p className="tabular-nums">
              Current overall example: {overallTotals.attended} / ({overallTotals.conducted} +{" "}
              {result.totalPlannedMissed}) × 100 ={" "}
              <strong className="text-[var(--text-primary)]">
                {result.overallAfterPct?.toFixed(1) ?? "—"}%
              </strong>
              . Cancelled and unreviewed suggested sessions are excluded until confirmed.
            </p>
          )}
        </div>
      </details>
    </section>
  );
}
