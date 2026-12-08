"use client";

import { Calculator } from "lucide-react";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/shared/Badges";
import type { TimetableSlotView } from "@/db/repositories/attendance.repo";
import {
  simulateLeaveImpact,
  type SubjectAttendanceSummary,
} from "@/lib/domain/attendance-math";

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
  const [selectedCounts, setSelectedCounts] = useState<Record<number, number>>({});

  const plannedBySubject = useMemo(() => {
    if (mode === "one_lecture") {
      return singleSubjectId ? { [singleSubjectId]: 1 } : {};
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
  }, [mode, singleSubjectId, todaySlots, subjects, selectedCounts]);

  const result = useMemo(
    () => simulateLeaveImpact(subjects, plannedBySubject, threshold),
    [subjects, plannedBySubject, threshold]
  );

  return (
    <section className="glass-card rounded-3xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
            <Calculator className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold">Leave-Impact Simulator</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Deterministic forecast against your {threshold}% threshold
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl bg-[var(--bg-muted)] p-1">
          {(
            [
              ["one_lecture", "One Lecture"],
              ["selected_subjects", "Selected Subjects"],
              ["full_day", "Full Day"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`min-h-9 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === id
                  ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === "one_lecture" && (
        <div className="mt-4">
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Choose lecture to skip
            <select
              value={singleSubjectId}
              onChange={(e) => setSingleSubjectId(Number(e.target.value))}
              className="mt-1.5 block min-h-11 w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm"
            >
              {subjects.map((s) => (
                <option key={s.subjectId} value={s.subjectId}>
                  {s.code} — {s.name} ({s.percentage?.toFixed(1) ?? "0"}%)
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {mode === "selected_subjects" && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => {
            const count = selectedCounts[s.subjectId] ?? 0;
            return (
              <div
                key={s.subjectId}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs"
              >
                <span className="truncate font-medium">{s.name}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Decrease missed lectures for ${s.name}`}
                    onClick={() =>
                      setSelectedCounts((prev) => ({
                        ...prev,
                        [s.subjectId]: Math.max(0, (prev[s.subjectId] ?? 0) - 1),
                      }))
                    }
                    className="h-8 w-8 rounded-lg border border-[var(--border-subtle)] font-bold"
                  >
                    -
                  </button>
                  <span className="w-4 text-center font-semibold tabular-nums">{count}</span>
                  <button
                    type="button"
                    aria-label={`Increase missed lectures for ${s.name}`}
                    onClick={() =>
                      setSelectedCounts((prev) => ({
                        ...prev,
                        [s.subjectId]: (prev[s.subjectId] ?? 0) + 1,
                      }))
                    }
                    className="h-8 w-8 rounded-lg border border-[var(--border-subtle)] font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Verdict Banner */}
      <div
        className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
          result.verdict.includes("below")
            ? "border-rose-500/30 bg-rose-500/10"
            : "border-emerald-500/30 bg-emerald-500/10"
        }`}
      >
        <div>
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Simulated Verdict ({result.totalPlannedMissed} missed)
          </div>
          <div className="mt-0.5 font-display text-base font-bold">{result.verdict}</div>
        </div>
        <div className="text-right tabular-nums">
          <div className="text-xs text-[var(--text-secondary)]">Overall Before → After</div>
          <div className="font-display text-lg font-bold">
            {result.overallBeforePct?.toFixed(1) ?? "—"}% →{" "}
            {result.overallAfterPct?.toFixed(1) ?? "—"}%
          </div>
        </div>
      </div>

      {/* Per-subject impact list */}
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {result.subjects
          .filter((s) => s.plannedMissed > 0)
          .map((s) => (
            <div
              key={s.subjectId}
              className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5"
            >
              <div className="min-w-0 pr-2">
                <div className="truncate text-sm font-semibold">{s.name}</div>
                <div className="text-xs tabular-nums text-[var(--text-secondary)]">
                  -{s.plannedMissed} class: {s.beforePct?.toFixed(1) ?? "—"}% →{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {s.afterPct?.toFixed(1) ?? "—"}%
                  </span>
                </div>
              </div>
              {s.afterStatus !== "no_data" && <StatusBadge status={s.afterStatus} />}
            </div>
          ))}
      </div>
    </section>
  );
}
