"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, RotateCcw } from "lucide-react";
import Link from "next/link";

interface HistoryEntry {
  id: number;
  subjectCode: string;
  subjectName: string;
  sessionDate: string;
  status: "suggested" | "present" | "absent" | "cancelled";
  source: string;
  reviewedAt: string | null;
  canUndoTo: string | null;
}

export default function AttendanceHistoryPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ entries: HistoryEntry[] }>({
    queryKey: ["attendance-history"],
    queryFn: async () => {
      const res = await fetch("/api/attendance/history");
      if (!res.ok) throw new Error("Failed to load history");
      return res.json();
    },
  });

  const actionMutation = useMutation({
    mutationFn: async (
      payload:
        | { action: "undo"; entryId: number }
        | { action: "edit"; entryId: number; status: "present" | "absent" | "cancelled" }
    ) => {
      const res = await fetch("/api/attendance/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Update failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance-history"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/attendance"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--bg-muted)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Attendance
        </Link>

        <a
          href="/api/attendance/history?format=csv"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export CSV
        </a>
      </div>

      <section className="glass-card rounded-3xl p-6">
        <h1 className="font-display text-2xl font-bold tracking-tight">Attendance History</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Edit past entries or undo your last confirmation. Cancelled and suggested entries do not
          count toward conducted classes.
        </p>

        {isLoading ? (
          <div className="mt-4 h-40 animate-pulse rounded-2xl bg-[var(--bg-muted)]" />
        ) : (
          <div className="mt-5 space-y-2.5">
            {(data?.entries ?? []).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-[11px] font-semibold">
                      {entry.subjectCode}
                    </span>
                    <span className="text-sm font-semibold">{entry.subjectName}</span>
                    <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] capitalize">
                      {entry.status}
                    </span>
                  </div>
                  <div className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                    {entry.sessionDate} • Source: {entry.source}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Change status for ${entry.subjectName} on ${entry.sessionDate}`}
                    value={entry.status === "suggested" ? "" : entry.status}
                    onChange={(e) => {
                      const v = e.target.value as "present" | "absent" | "cancelled";
                      if (v) actionMutation.mutate({ action: "edit", entryId: entry.id, status: v });
                    }}
                    className="min-h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs"
                  >
                    {entry.status === "suggested" && <option value="">Pending review</option>}
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                  {entry.canUndoTo && (
                    <button
                      type="button"
                      onClick={() => actionMutation.mutate({ action: "undo", entryId: entry.id })}
                      className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-medium hover:bg-[var(--bg-muted)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Undo
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
