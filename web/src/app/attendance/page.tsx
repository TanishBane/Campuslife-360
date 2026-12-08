"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, CheckCircle2, History, MapPin, PlusCircle, Upload } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AttendanceRing } from "@/components/attendance/AttendanceRing";
import { LeaveSimulator } from "@/components/attendance/LeaveSimulator";
import { LocationConsentDialog } from "@/components/attendance/LocationConsentDialog";
import { SwipeReviewCard } from "@/components/attendance/SwipeReviewCard";
import { DemoDataBadge, StatusBadge } from "@/components/shared/Badges";
import type { AttendanceDashboardData } from "@/db/repositories/attendance.repo";

export default function AttendancePage() {
  const queryClient = useQueryClient();
  const [consentOpen, setConsentOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const { data, isLoading } = useQuery<AttendanceDashboardData>({
    queryKey: ["attendance-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/attendance");
      if (!res.ok) throw new Error("Failed to load attendance");
      return res.json();
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async (payload: { entryId: number; status: "present" | "absent" | "cancelled" }) => {
      const res = await fetch("/api/attendance/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Review failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["demo-state"] });
    },
  });

  const consentMutation = useMutation({
    mutationFn: async (granted: boolean) => {
      const res = await fetch("/api/attendance/location", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "consent", granted }),
      });
      if (!res.ok) throw new Error("Consent update failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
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
      if (!res.ok) throw new Error(json.error || "Failed to prepare suggestions");
      return json as { created: number; withinGeofence: boolean; distanceMeters?: number };
    },
    onSuccess: (res) => {
      setStatusMessage(
        res.created > 0
          ? `Prepared ${res.created} suggested session(s) for End-of-Day review.`
          : "All scheduled sessions for today are already prepared or outside the class window."
      );
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["demo-state"] });
    },
    onError: (err: Error) => {
      setStatusMessage(err.message);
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
      setStatusMessage("Browser Geolocation unavailable — use Manual Today's Classes instead.");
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
        setStatusMessage("Location permission denied — use Manual Today's Classes instead.");
      },
      { timeout: 6000 }
    );
  };

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-3xl bg-[var(--bg-card)]" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-44 animate-pulse rounded-3xl bg-[var(--bg-card)]" />
          <div className="h-44 animate-pulse rounded-3xl bg-[var(--bg-card)]" />
          <div className="h-44 animate-pulse rounded-3xl bg-[var(--bg-card)]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DemoDataBadge />
              <span className="rounded-full bg-[var(--bg-muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                Threshold: {data.threshold}%
              </span>
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Smart Attendance
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Deterministic counts only. Location prepares suggestions while open; you confirm before
              records update.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/attendance/timetable"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Timetable &amp; OCR
            </Link>
            <Link
              href="/attendance/history"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-sm font-medium hover:bg-[var(--bg-muted)]"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              History &amp; CSV
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="flex items-center gap-4 rounded-2xl bg-[var(--bg-muted)]/60 p-4">
            <AttendanceRing percentage={data.overall.percentage} status={data.overall.status} size={88} />
            <div>
              <div className="text-xs text-[var(--text-secondary)]">Overall Attendance</div>
              <div className="font-display text-2xl font-bold tabular-nums">
                {data.overall.percentage?.toFixed(1) ?? "0.0"}%
              </div>
              <div className="mt-1 flex items-center gap-2">
                {data.overall.status !== "no_data" && <StatusBadge status={data.overall.status} />}
                <span className="text-xs tabular-nums text-[var(--text-secondary)]">
                  {data.overall.attended}/{data.overall.conducted}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-[var(--bg-muted)]/60 p-4 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold">
                Foreground Campus Proximity &amp; Manual Fallback
              </div>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {data.simulateCampusPresence
                  ? "Demo Presence: ON CAMPUS"
                  : data.locationConsentGranted
                    ? "Foreground consent enabled"
                    : "Location opt-in off"}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Web location works only while open (no background tracking) and never proves classroom
              presence.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={suggestMutation.isPending}
                onClick={handleGeofenceCheck}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-muted)]"
              >
                <MapPin className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                {data.simulateCampusPresence
                  ? "Prepare Simulated Campus Suggestions"
                  : "Check Campus Proximity Now"}
              </button>
              <button
                type="button"
                disabled={suggestMutation.isPending}
                onClick={() => suggestMutation.mutate({ mode: "manual" })}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium hover:bg-[var(--bg-muted)]"
              >
                <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Add Today&apos;s Classes Manually
              </button>
            </div>
            {statusMessage && (
              <p className="mt-2 text-xs font-medium text-[var(--accent-soft-fg)]">{statusMessage}</p>
            )}
          </div>
        </div>
      </section>

      <section className="glass-card rounded-3xl p-6">
        <div>
          <h2 className="font-display text-lg font-bold">
            End-of-Day Review ({data.pendingReviews.length} pending)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Only confirmed entries update your attendance record. Swipe right for Present, left
            for Absent, or tap a button.
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {data.pendingReviews.length === 0 ? (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-[var(--border-subtle)] p-5 text-sm text-[var(--text-secondary)]">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-hidden="true" />
              All suggested sessions reviewed! Use Demo Mode &rarr; Advance Day or Manual Add to
              prepare more.
            </div>
          ) : (
            data.pendingReviews.map((item) => (
              <SwipeReviewCard
                key={item.entryId}
                item={item}
                disabled={reviewMutation.isPending}
                onConfirm={(entryId, status) => reviewMutation.mutate({ entryId, status })}
              />
            ))
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <h2 className="font-display text-lg font-bold">Subject Breakdown</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.subjects.map((sub) => (
              <div
                key={sub.subjectId}
                className="glass-card flex items-center gap-4 rounded-2xl p-4"
              >
                <AttendanceRing percentage={sub.percentage} status={sub.status} size={74} strokeWidth={7} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      {sub.code}
                    </span>
                    {sub.status !== "no_data" && <StatusBadge status={sub.status} />}
                  </div>
                  <div className="truncate font-display text-base font-bold">{sub.name}</div>
                  <div className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                    {sub.attended}/{sub.conducted} attended
                  </div>
                  <div className="mt-1 text-xs font-medium">
                    {sub.status === "danger" ? (
                      <span className="text-rose-600 dark:text-[#fb7185]">
                        {sub.mustAttend === null
                          ? "Recovery impossible at 100%"
                          : `Attend next ${sub.mustAttend} to reach ${data.threshold}%`}
                      </span>
                    ) : (
                      <span className="text-emerald-700 dark:text-[#34d399]">
                        Can miss {sub.canMiss} more while staying &ge; {data.threshold}%
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold">Today&apos;s Schedule</h2>
          <div className="glass-card space-y-2.5 rounded-2xl p-4">
            {data.todaySlots.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No classes scheduled today.</p>
            ) : (
              data.todaySlots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-muted)]/60 px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold">{slot.subjectName}</div>
                    <div className="text-[var(--text-secondary)]">
                      {slot.subjectCode} • {slot.room || "Campus"}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 font-medium tabular-nums text-[var(--text-secondary)]">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {slot.startTime}
                  </div>
                </div>
              ))
            )}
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
        onGrant={() => consentMutation.mutate(true)}
      />
    </div>
  );
}
