"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  MapPin,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AttendanceRing } from "@/components/attendance/AttendanceRing";
import { LeaveSimulator } from "@/components/attendance/LeaveSimulator";
import { LocationConsentDialog } from "@/components/attendance/LocationConsentDialog";
import { SwipeReviewCard } from "@/components/attendance/SwipeReviewCard";
import { DemoDataBadge, StatusBadge } from "@/components/shared/Badges";
import type { AttendanceDashboardData } from "@/db/repositories/attendance.repo";
import { cn } from "@/lib/utils";

interface HistoryEntry {
  id: number;
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  sessionDate: string;
  status: "suggested" | "present" | "absent" | "cancelled";
  source: string;
  reviewedAt: string | null;
  canUndoTo: string | null;
}

interface LastReviewedFeedback {
  entryId: number;
  subjectName: string;
  status: "present" | "absent" | "cancelled";
}

const CONFIRMED_STATUS_META: Record<
  "present" | "absent" | "cancelled",
  { label: string; className: string; Icon: typeof CheckCircle2 }
> = {
  present: {
    label: "Present",
    className: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    Icon: CheckCircle2,
  },
  absent: {
    label: "Absent",
    className: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400",
    Icon: XCircle,
  },
  cancelled: {
    label: "Cancelled",
    className: "border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]",
    Icon: Ban,
  },
};

export default function AttendancePage() {
  const queryClient = useQueryClient();
  const [consentOpen, setConsentOpen] = useState(false);
  const [reviewTab, setReviewTab] = useState<"pending" | "confirmed">("pending");
  const [statusFeedback, setStatusFeedback] = useState<{
    tone: "info" | "error";
    text: string;
  } | null>(null);
  const [pendingCard, setPendingCard] = useState<{
    entryId: number;
    status: "present" | "absent" | "cancelled";
  } | null>(null);
  const [lastReviewed, setLastReviewed] = useState<LastReviewedFeedback | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery<AttendanceDashboardData>({
    queryKey: ["attendance-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/attendance");
      if (!res.ok) throw new Error("Could not load attendance data. Please try again.");
      return res.json();
    },
  });

  const { data: historyData } = useQuery<{ entries: HistoryEntry[] }>({
    queryKey: ["attendance-history"],
    queryFn: async () => {
      const res = await fetch("/api/attendance/history");
      if (!res.ok) throw new Error("Failed to load attendance history");
      return res.json();
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async (payload: {
      entryId: number;
      status: "present" | "absent" | "cancelled";
      subjectName: string;
    }) => {
      setPendingCard({ entryId: payload.entryId, status: payload.status });
      setReviewError(null);
      const res = await fetch("/api/attendance/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryId: payload.entryId, status: payload.status }),
      });
      if (!res.ok) throw new Error("Could not save attendance review. Please try again.");
      return payload;
    },
    onSuccess: (payload) => {
      setLastReviewed({
        entryId: payload.entryId,
        subjectName: payload.subjectName,
        status: payload.status,
      });
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-history"] });
      queryClient.invalidateQueries({ queryKey: ["demo-state"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => {
      setReviewError(err.message);
    },
    onSettled: () => {
      setPendingCard(null);
    },
  });

  const historyActionMutation = useMutation({
    mutationFn: async (
      payload:
        | { action: "undo"; entryId: number }
        | { action: "edit"; entryId: number; status: "present" | "absent" | "cancelled" }
    ) => {
      setReviewError(null);
      const res = await fetch("/api/attendance/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Could not update attendance session.");
      return res.json();
    },
    onSuccess: (_res, variables) => {
      if (variables.action === "undo") {
        setLastReviewed(null);
      }
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-history"] });
      queryClient.invalidateQueries({ queryKey: ["demo-state"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => {
      setReviewError(err.message);
    },
  });

  const consentMutation = useMutation({
    mutationFn: async (granted: boolean) => {
      const res = await fetch("/api/attendance/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "consent", granted }),
      });
      if (!res.ok) throw new Error("Could not update location consent.");
      return { granted };
    },
    onSuccess: ({ granted }) => {
      setStatusFeedback({
        tone: "info",
        text: granted
          ? "Foreground campus proximity enabled. Tap Check Campus Proximity Now when on campus."
          : "Location opt-in paused. You can still queue today's classes manually anytime.",
      });
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
    },
    onError: (err: Error) => {
      setStatusFeedback({ tone: "error", text: err.message });
    },
  });

  const suggestMutation = useMutation({
    mutationFn: async (payload: { mode: "geofence" | "manual"; lat?: number; lng?: number }) => {
      const res = await fetch("/api/attendance/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "suggest", ...payload }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to prepare suggestions.");
      return json as { created: number; withinGeofence: boolean; distanceMeters?: number };
    },
    onSuccess: (res, variables) => {
      if (variables.mode === "geofence" && !res.withinGeofence) {
        const dist =
          res.distanceMeters !== undefined ? ` (~${Math.round(res.distanceMeters)}m away)` : "";
        setStatusFeedback({
          tone: "info",
          text: `Outside campus geofence${dist}. No suggestions prepared—use Manual mode if needed.`,
        });
      } else if (res.created > 0) {
        setStatusFeedback({
          tone: "info",
          text: `Prepared ${res.created} suggested session(s) for End-of-Day review.`,
        });
        setReviewTab("pending");
      } else {
        setStatusFeedback({
          tone: "info",
          text: "All scheduled sessions for today are already queued or outside the active class window.",
        });
      }
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-history"] });
      queryClient.invalidateQueries({ queryKey: ["demo-state"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => {
      setStatusFeedback({ tone: "error", text: err.message });
    },
  });

  const handleGeofenceCheck = () => {
    if (data?.simulateCampusPresence) {
      suggestMutation.mutate({ mode: "geofence" });
      return;
    }
    if (!data?.locationConsentGranted) {
      setConsentOpen(true);
      return;
    }
    if (!("geolocation" in navigator)) {
      setStatusFeedback({
        tone: "error",
        text: "Browser Geolocation unavailable — use Queue Today's Classes Manually instead.",
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        suggestMutation.mutate({
          mode: "geofence",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {
        setStatusFeedback({
          tone: "error",
          text: "Location permission denied — use Queue Today's Classes Manually instead.",
        });
      },
      { timeout: 6000 }
    );
  };

  const recentConfirmed = useMemo(() => {
    return (historyData?.entries ?? [])
      .filter((e) => e.status !== "suggested")
      .slice(0, 6);
  }, [historyData?.entries]);

  const unqueuedTodaySlots = useMemo(() => {
    if (!data) return [];
    const pendingSubjectIds = new Set(data.pendingReviews.map((p) => p.subjectId));
    const latestDate = historyData?.entries[0]?.sessionDate;
    const confirmedTodaySubjectIds = new Set(
      (historyData?.entries ?? [])
        .filter((e) => e.sessionDate === latestDate && e.status !== "suggested")
        .map((e) => e.subjectId)
    );
    return data.todaySlots.filter(
      (sl) => !pendingSubjectIds.has(sl.subjectId) && !confirmedTodaySubjectIds.has(sl.subjectId)
    );
  }, [data, historyData?.entries]);

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading Smart Attendance">
        <div className="h-52 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
        <div className="h-44 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="h-36 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
          <div className="h-36 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
          <div className="h-36 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <section
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
        role="alert"
      >
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-lg font-semibold">Unable to load Smart Attendance</h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {error instanceof Error
                  ? error.message
                  : "Something went wrong while fetching your attendance summary."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try Again
          </button>
        </div>
      </section>
    );
  }

  const safeCount = data.subjects.filter((s) => s.status === "safe").length;
  const watchCount = data.subjects.filter((s) => s.status === "watch").length;
  const dangerCount = data.subjects.filter((s) => s.status === "danger").length;
  const attentionSubjects = data.subjects.filter(
    (s) => s.status === "danger" || s.status === "watch"
  );

  return (
    <div className="space-y-6">
      {/* Header & Top KPI Summary */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DemoDataBadge />
              <Link
                href="/settings"
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
              >
                <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                Target: <span className="font-semibold tabular-nums">{data.threshold}%</span>
              </Link>
              {data.simulateCampusPresence && (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  Demo location simulation active
                </span>
              )}
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Smart Attendance
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
              Deterministic attendance tracking. Foreground proximity prepares suggestions during
              scheduled lecture windows; you confirm before any record updates.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/attendance/timetable"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Timetable &amp; OCR
            </Link>
            <Link
              href="/attendance/history"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              History &amp; CSV
            </Link>
          </div>
        </div>

        {/* Overall KPI + Foreground Proximity Strip */}
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="flex items-center gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-4">
            <AttendanceRing
              percentage={data.overall.percentage}
              status={data.overall.status}
              size={88}
              strokeWidth={6}
              threshold={data.threshold}
              decimals={1}
            />
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Overall Attendance
              </div>
              <div className="font-display text-2xl font-semibold tabular-nums">
                {data.overall.percentage !== null ? `${data.overall.percentage.toFixed(1)}%` : "—"}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {data.overall.status !== "no_data" && <StatusBadge status={data.overall.status} />}
                <span className="text-xs tabular-nums text-[var(--text-secondary)]">
                  {data.overall.attended}/{data.overall.conducted} sessions
                </span>
              </div>
              {data.subjects.length > 0 && (
                <div className="pt-0.5 text-[11px] tabular-nums text-[var(--text-secondary)]">
                  {safeCount} Safe · {watchCount} Watch · {dangerCount} Danger
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-4 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Location-Assisted Attendance &amp; Manual Fallback
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums",
                  data.simulateCampusPresence || data.locationConsentGranted
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]"
                )}
              >
                <MapPin className="h-3 w-3" aria-hidden="true" />
                {data.simulateCampusPresence
                  ? `Demo Presence Active (${data.campusRadiusMeters}m geofence)`
                  : data.locationConsentGranted
                    ? `Foreground Opt-In On (${data.campusRadiusMeters}m geofence)`
                    : "Location opt-in off"}
              </span>
            </div>

            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Web location works only while open (no background tracking) and cannot prove classroom
              presence. Matches scheduled lecture windows against campus geofence to queue{" "}
              <em>suggested</em> entries.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={suggestMutation.isPending}
                onClick={handleGeofenceCheck}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] disabled:opacity-60"
              >
                {suggestMutation.isPending && suggestMutation.variables?.mode === "geofence" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent-soft-fg)]" aria-hidden="true" />
                )}
                {data.simulateCampusPresence
                  ? "Prepare Simulated Campus Suggestions"
                  : "Check Campus Proximity Now"}
              </button>

              <button
                type="button"
                disabled={suggestMutation.isPending}
                onClick={() => suggestMutation.mutate({ mode: "manual" })}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] disabled:opacity-60"
              >
                {suggestMutation.isPending && suggestMutation.variables?.mode === "manual" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Queue Today&apos;s Classes Manually
              </button>

              {data.locationConsentGranted && !data.simulateCampusPresence && (
                <button
                  type="button"
                  disabled={consentMutation.isPending}
                  onClick={() => consentMutation.mutate(false)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                >
                  Revoke location opt-in
                </button>
              )}
            </div>

            {statusFeedback && (
              <p
                role="status"
                aria-live="polite"
                className={cn(
                  "mt-2.5 text-xs font-medium",
                  statusFeedback.tone === "error"
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-[var(--accent-soft-fg)]"
                )}
              >
                {statusFeedback.text}
              </p>
            )}
          </div>
        </div>

        {/* Subjects needing attention strip */}
        {attentionSubjects.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/25 bg-amber-500/8 px-4 py-3 text-xs">
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <div>
                <span className="font-semibold text-[var(--text-primary)]">
                  {attentionSubjects.length} subject
                  {attentionSubjects.length === 1 ? "" : "s"} needing attention:
                </span>{" "}
                <span className="tabular-nums text-[var(--text-secondary)]">
                  {attentionSubjects
                    .map((s) =>
                      s.status === "danger"
                        ? `${s.code} (${s.percentage?.toFixed(1) ?? "0"}% — attend next ${s.mustAttend ?? "∞"})`
                        : `${s.code} (${s.percentage?.toFixed(1) ?? "0"}% — buffer ${s.canMiss})`
                    )
                    .join(" · ")}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* End-of-Day Review & Session Correction */}
      <section
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
        aria-labelledby="eod-review-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="eod-review-heading" className="font-display text-lg font-semibold">
              End-of-Day Review
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Confirm suggested sessions or correct recently logged classes. Only confirmed Present
              and Absent entries affect attendance %.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Review queue filter"
            className="flex gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={reviewTab === "pending"}
              onClick={() => setReviewTab("pending")}
              className={cn(
                "min-h-9 rounded-md px-3 py-1 text-xs font-medium tabular-nums transition",
                reviewTab === "pending"
                  ? "bg-[var(--accent-bg)] font-semibold text-[var(--accent-fg)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              Suggested ({data.pendingReviews.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={reviewTab === "confirmed"}
              onClick={() => setReviewTab("confirmed")}
              className={cn(
                "min-h-9 rounded-md px-3 py-1 text-xs font-medium tabular-nums transition",
                reviewTab === "confirmed"
                  ? "bg-[var(--accent-bg)] font-semibold text-[var(--accent-fg)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              Confirmed &amp; Corrections ({recentConfirmed.length})
            </button>
          </div>
        </div>

        {lastReviewed && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/25 bg-emerald-500/8 px-4 py-2.5 text-xs"
          >
            <div className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Confirmed <strong>{lastReviewed.subjectName}</strong> as{" "}
                <strong className="capitalize">{lastReviewed.status}</strong>.
              </span>
            </div>
            <button
              type="button"
              disabled={historyActionMutation.isPending}
              onClick={() => historyActionMutation.mutate({ action: "undo", entryId: lastReviewed.entryId })}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Undo
            </button>
          </div>
        )}

        {reviewError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-400"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {reviewError}
          </div>
        )}

        {reviewTab === "pending" ? (
          <div className="mt-4 space-y-3">
            {data.pendingReviews.length === 0 ? (
              <div className="flex flex-col justify-between gap-4 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-base)] p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      No pending suggested sessions
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {unqueuedTodaySlots.length > 0
                        ? `${unqueuedTodaySlots.length} scheduled session(s) today have not been queued yet.`
                        : "All scheduled sessions are reviewed. Use Demo Mode → Advance Day or Queue Today's Classes Manually to prepare more."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={suggestMutation.isPending}
                  onClick={() => suggestMutation.mutate({ mode: "manual" })}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                >
                  <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Queue Today&apos;s Classes
                </button>
              </div>
            ) : (
              data.pendingReviews.map((item) => (
                <SwipeReviewCard
                  key={item.entryId}
                  item={item}
                  disabled={reviewMutation.isPending}
                  pendingStatus={
                    pendingCard?.entryId === item.entryId ? pendingCard.status : null
                  }
                  onConfirm={(entryId, status) =>
                    reviewMutation.mutate({ entryId, status, subjectName: item.subjectName })
                  }
                />
              ))
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {recentConfirmed.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border-subtle)] p-5 text-center text-xs text-[var(--text-secondary)]">
                No confirmed sessions yet. Confirm a suggested session first.
              </div>
            ) : (
              recentConfirmed.map((entry) => {
                const statusKey = entry.status as "present" | "absent" | "cancelled";
                const meta = CONFIRMED_STATUS_META[statusKey];
                const Icon = meta.Icon;
                return (
                  <div
                    key={entry.id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 font-display text-[11px] font-semibold">
                          {entry.subjectCode}
                        </span>
                        <span className="text-sm font-semibold">{entry.subjectName}</span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
                            meta.className
                          )}
                        >
                          <Icon className="h-3 w-3" aria-hidden="true" />
                          {meta.label}
                        </span>
                      </div>
                      <div className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                        {entry.sessionDate} · Source: <span className="capitalize">{entry.source}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        disabled={historyActionMutation.isPending}
                        aria-label={`Correct status for ${entry.subjectName} on ${entry.sessionDate}`}
                        value={entry.status}
                        onChange={(e) => {
                          const v = e.target.value as "present" | "absent" | "cancelled";
                          historyActionMutation.mutate({ action: "edit", entryId: entry.id, status: v });
                        }}
                        className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs"
                      >
                        <option value="present">Present</option>
                        <option value="absent">Absent</option>
                        <option value="cancelled">Cancelled</option>
                      </select>

                      {entry.canUndoTo && (
                        <button
                          type="button"
                          disabled={historyActionMutation.isPending}
                          onClick={() =>
                            historyActionMutation.mutate({ action: "undo", entryId: entry.id })
                          }
                          className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs font-medium hover:bg-[var(--bg-muted)]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          Undo
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div className="pt-1 text-right">
              <Link
                href="/attendance/history"
                className="text-xs font-semibold text-[var(--accent-soft-fg)] underline-offset-4 hover:underline"
              >
                Open full attendance history →
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Subject Breakdown + Today's Lecture Schedule */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">Subject-wise Breakdown</h2>
            <span className="text-xs tabular-nums text-[var(--text-secondary)]">
              {data.subjects.length} {data.subjects.length === 1 ? "subject" : "subjects"}
            </span>
          </div>

          {data.subjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
              <h3 className="font-display text-base font-semibold">No subjects tracked yet</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Upload a timetable photo or add your weekly subjects to track attendance against your{" "}
                {data.threshold}% threshold.
              </p>
              <Link
                href="/attendance/timetable"
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Set Up Timetable
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.subjects.map((sub) => {
                const pct = sub.percentage ?? 0;
                const margin =
                  sub.percentage !== null ? sub.percentage - data.threshold : null;
                return (
                  <article
                    key={sub.subjectId}
                    className="flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4"
                  >
                    <AttendanceRing
                      percentage={sub.percentage}
                      status={sub.status}
                      size={74}
                      strokeWidth={6}
                      threshold={data.threshold}
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-1.5 py-0.5 font-display text-[11px] font-semibold text-[var(--text-secondary)]">
                          {sub.code}
                        </span>
                        {sub.status !== "no_data" && <StatusBadge status={sub.status} />}
                      </div>

                      <div>
                        <h3 className="truncate font-display text-base font-semibold leading-snug">
                          {sub.name}
                        </h3>
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {sub.faculty}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs tabular-nums text-[var(--text-secondary)]">
                        <span>
                          {sub.attended}/{sub.conducted} attended
                        </span>
                        <span>
                          {margin !== null
                            ? `${margin >= 0 ? "+" : ""}${margin.toFixed(1)} pp vs ${data.threshold}%`
                            : "—"}
                        </span>
                      </div>

                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                        <div
                          aria-hidden="true"
                          className={cn(
                            "h-full rounded-full",
                            sub.status === "danger"
                              ? "bg-rose-500"
                              : sub.status === "watch"
                                ? "bg-amber-500"
                                : sub.status === "safe"
                                  ? "bg-emerald-500"
                                  : "bg-slate-500"
                          )}
                          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                        />
                      </div>

                      <div className="text-xs font-medium tabular-nums">
                        {sub.status === "no_data" ? (
                          <span className="text-[var(--text-secondary)]">
                            No reviewed classes yet
                          </span>
                        ) : sub.status === "danger" ? (
                          <span className="text-rose-600 dark:text-rose-400">
                            {sub.mustAttend === null
                              ? "Recovery impossible at 100%"
                              : `Attend next ${sub.mustAttend} to reach ${data.threshold}%`}
                          </span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            {sub.canMiss} session{sub.canMiss === 1 ? "" : "s"} available before{" "}
                            {data.threshold}%
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming / Today's Schedule */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">Today&apos;s Schedule</h2>
            <Link
              href="/attendance/timetable"
              className="text-xs font-semibold text-[var(--accent-soft-fg)] underline-offset-4 hover:underline"
            >
              Edit timetable
            </Link>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <div className="space-y-2.5">
              {data.todaySlots.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-secondary)]">
                  No lectures scheduled today.
                </div>
              ) : (
                data.todaySlots.map((slot) => {
                  const isPending = data.pendingReviews.some((p) => p.subjectId === slot.subjectId);
                  return (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-semibold text-[var(--text-primary)]">
                            {slot.subjectName}
                          </span>
                          {isPending && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
                              <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                              Pending
                            </span>
                          )}
                        </div>
                        <div className="text-[var(--text-secondary)]">
                          {slot.subjectCode} · {slot.room || "Campus"}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1 font-medium tabular-nums text-[var(--text-secondary)]">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {slot.startTime}–{slot.endTime}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      <LeaveSimulator
        subjects={data.subjects}
        todaySlots={data.todaySlots}
        threshold={data.threshold}
      />

      <LocationConsentDialog
        open={consentOpen}
        onOpenChange={setConsentOpen}
        isPending={consentMutation.isPending}
        onGrant={() => consentMutation.mutate(true)}
      />
    </div>
  );
}
