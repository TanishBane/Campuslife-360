"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  Download,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";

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

const STATUS_DISPLAY: Record<
  HistoryEntry["status"],
  { label: string; className: string; Icon: typeof CheckCircle2 }
> = {
  present: {
    label: "Present",
    className:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    Icon: CheckCircle2,
  },
  absent: {
    label: "Absent",
    className: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    Icon: XCircle,
  },
  cancelled: {
    label: "Cancelled",
    className:
      "border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]",
    Icon: Ban,
  },
  suggested: {
    label: "Pending review",
    className: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    Icon: Clock,
  },
};

function downloadFilteredCsv(rows: HistoryEntry[]) {
  const header = "id,date,subject_code,subject_name,status,source,reviewed_at";
  const csvRows = rows.map((r) =>
    [
      r.id,
      r.sessionDate,
      `"${r.subjectCode.replace(/"/g, '""')}"`,
      `"${r.subjectName.replace(/"/g, '""')}"`,
      r.status,
      r.source,
      r.reviewedAt ?? "",
    ].join(",")
  );
  const blob = new Blob([[header, ...csvRows].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "campuslife360-attendance-filtered.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AttendanceHistoryPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | HistoryEntry["status"]>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [actionBanner, setActionBanner] = useState<{
    tone: "info" | "error";
    text: string;
  } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{ entries: HistoryEntry[] }>({
    queryKey: ["attendance-history"],
    queryFn: async () => {
      const res = await fetch("/api/attendance/history");
      if (!res.ok) throw new Error("Failed to load attendance history.");
      return res.json();
    },
  });

  const actionMutation = useMutation({
    mutationFn: async (
      payload:
        | { action: "undo"; entryId: number }
        | { action: "edit"; entryId: number; status: "present" | "absent" | "cancelled" }
    ) => {
      setActionBanner(null);
      const res = await fetch("/api/attendance/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Could not update attendance entry.");
      return res.json();
    },
    onSuccess: (_data, variables) => {
      setActionBanner({
        tone: "info",
        text:
          variables.action === "undo"
            ? "Reverted last status change."
            : `Updated session status to ${variables.status}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["attendance-history"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => {
      setActionBanner({ tone: "error", text: err.message });
    },
  });

  const entries = useMemo(() => data?.entries ?? [], [data?.entries]);

  const subjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of entries) {
      if (!map.has(e.subjectCode)) {
        map.set(e.subjectCode, e.subjectName);
      }
    }
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [entries]);

  const sourceOptions = useMemo(() => {
    return Array.from(new Set(entries.map((e) => e.source))).sort();
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (statusFilter !== "all" && entry.status !== statusFilter) return false;
      if (subjectFilter !== "all" && entry.subjectCode !== subjectFilter) return false;
      if (sourceFilter !== "all" && entry.source !== sourceFilter) return false;
      if (q) {
        const match =
          entry.subjectName.toLowerCase().includes(q) ||
          entry.subjectCode.toLowerCase().includes(q) ||
          entry.sessionDate.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [entries, statusFilter, subjectFilter, sourceFilter, searchQuery]);

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let cancelled = 0;
    let suggested = 0;
    for (const e of entries) {
      if (e.status === "present") present += 1;
      else if (e.status === "absent") absent += 1;
      else if (e.status === "cancelled") cancelled += 1;
      else if (e.status === "suggested") suggested += 1;
    }
    return { total: entries.length, present, absent, cancelled, suggested };
  }, [entries]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    subjectFilter !== "all" ||
    sourceFilter !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setSubjectFilter("all");
    setSourceFilter("all");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/attendance"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-sm font-medium transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Attendance
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters && filteredEntries.length > 0 && (
            <button
              type="button"
              onClick={() => downloadFilteredCsv(filteredEntries)}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-sm font-medium transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export Filtered ({filteredEntries.length})
            </button>
          )}
          <a
            href="/api/attendance/history?format=csv"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export All CSV
          </a>
        </div>
      </div>

      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Attendance History</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Filter session logs, correct past statuses, or undo your last confirmation. Cancelled
            and suggested entries never count toward conducted classes.
          </p>
        </div>

        {/* Summary Counters */}
        {!isLoading && !isError && (
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {[
              { label: "Total Logs", value: counts.total },
              { label: "Present", value: counts.present },
              { label: "Absent", value: counts.absent },
              { label: "Cancelled", value: counts.cancelled },
              { label: "Pending", value: counts.suggested },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3.5 py-2.5"
              >
                <div className="text-[11px] text-[var(--text-secondary)]">{stat.label}</div>
                <div className="font-display text-lg font-semibold tabular-nums">{stat.value}</div>
              </div>
            ))}
          </div>
        )}

        {/* Filter Bar */}
        <div className="mt-5 space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-4">
          <div className="grid gap-3 md:grid-cols-3">
            <label className="relative block">
              <span className="sr-only">Search attendance logs</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search subject, code, or YYYY-MM-DD"
                className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] pr-9 pl-9 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </label>

            <label className="block">
              <span className="sr-only">Filter by subject</span>
              <select
                aria-label="Filter by subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
              >
                <option value="all">All subjects ({subjectOptions.length})</option>
                {subjectOptions.map((sub) => (
                  <option key={sub.code} value={sub.code}>
                    {sub.code} — {sub.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="sr-only">Filter by source</span>
              <select
                aria-label="Filter by source"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs capitalize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
              >
                <option value="all">All sources</option>
                {sourceOptions.map((src) => (
                  <option key={src} value={src}>
                    Source: {src}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status filter">
              <Filter className="mr-1 h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
              {(
                [
                  ["all", "All"],
                  ["present", "Present"],
                  ["absent", "Absent"],
                  ["cancelled", "Cancelled"],
                  ["suggested", "Pending"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={statusFilter === value}
                  onClick={() => setStatusFilter(value)}
                  className={cn(
                    "min-h-9 rounded-md border px-3 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]",
                    statusFilter === value
                      ? "border-[var(--accent-bg)] bg-[var(--accent-bg)] font-semibold text-[var(--accent-fg)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex min-h-9 items-center gap-1 rounded-md px-2.5 text-xs font-semibold text-[var(--accent-soft-fg)] hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {actionBanner && (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "mt-4 flex items-center gap-2 rounded-lg border px-4 py-3 text-xs font-medium",
              actionBanner.tone === "error"
                ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
            )}
          >
            {actionBanner.tone === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {actionBanner.text}
          </div>
        )}

        {isLoading ? (
          <div className="mt-5 space-y-2.5" aria-busy="true" aria-label="Loading attendance history">
            <div className="h-20 animate-pulse rounded-lg bg-[var(--bg-muted)]" />
            <div className="h-20 animate-pulse rounded-lg bg-[var(--bg-muted)]" />
            <div className="h-20 animate-pulse rounded-lg bg-[var(--bg-muted)]" />
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs"
          >
            <span className="font-medium text-rose-700 dark:text-rose-400">
              Failed to load attendance history.
            </span>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--bg-card)] px-3 py-1.5 font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try Again
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-[var(--border-subtle)] p-6 text-center">
            <p className="text-sm font-semibold">No attendance entries logged yet</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Confirm classes from the End-of-Day Review queue on the Attendance dashboard to see
              them here.
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-[var(--border-subtle)] p-6 text-center">
            <p className="text-sm font-semibold">No logs match your current filters</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Try clearing your search query or switching status filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--bg-muted)]"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-2">
            {filteredEntries.map((entry) => {
              const display = STATUS_DISPLAY[entry.status];
              const StatusIcon = display.Icon;
              return (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 font-display text-[11px] font-semibold">
                        {entry.subjectCode}
                      </span>
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {entry.subjectName}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
                          display.className
                        )}
                      >
                        <StatusIcon className="h-3 w-3" aria-hidden="true" />
                        {display.label}
                      </span>
                    </div>
                    <div className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                      {entry.sessionDate} · Source: <span className="capitalize">{entry.source}</span>
                      {entry.reviewedAt && (
                        <span> · Reviewed {entry.reviewedAt.slice(0, 10)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <select
                      disabled={actionMutation.isPending}
                      aria-label={`Change status for ${entry.subjectName} on ${entry.sessionDate}`}
                      value={entry.status === "suggested" ? "" : entry.status}
                      onChange={(e) => {
                        const v = e.target.value as "present" | "absent" | "cancelled";
                        if (v) {
                          actionMutation.mutate({ action: "edit", entryId: entry.id, status: v });
                        }
                      }}
                      className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] disabled:opacity-60"
                    >
                      {entry.status === "suggested" && <option value="">Pending review</option>}
                      <option value="present">Present</option>
                      <option value="absent">Absent</option>
                      <option value="cancelled">Cancelled</option>
                    </select>

                    {entry.canUndoTo && (
                      <button
                        type="button"
                        disabled={actionMutation.isPending}
                        aria-label={`Undo last change for ${entry.subjectName} on ${entry.sessionDate} (revert to ${entry.canUndoTo})`}
                        onClick={() => actionMutation.mutate({ action: "undo", entryId: entry.id })}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] disabled:opacity-60"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Undo ({entry.canUndoTo})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
