"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Sliders } from "lucide-react";
import { useState } from "react";
import { PrototypeBadge } from "@/components/shared/Badges";
import type { AttendanceDashboardData } from "@/db/repositories/attendance.repo";

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [thresholdInput, setThresholdInput] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);

  const { data } = useQuery<AttendanceDashboardData>({
    queryKey: ["attendance-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/attendance");
      if (!res.ok) throw new Error("Failed to load settings");
      return res.json();
    },
  });

  const thresholdMutation = useMutation({
    mutationFn: async (threshold: number) => {
      const res = await fetch("/api/attendance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threshold }),
      });
      if (!res.ok) throw new Error("Failed to save threshold");
      return res.json();
    },
    onSuccess: () => {
      setSavedMsg(true);
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
    },
  });

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
        <PrototypeBadge />
        <h1 className="font-display text-2xl font-bold tracking-tight">Settings &amp; About</h1>
        <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
          CampusLife 360 is a competition prototype for Indian college students (initial context: NM
          College &amp; SVKM campuses, Vile Parle, Mumbai).
        </p>

        <div className="max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
          <div className="flex items-center gap-2 font-display text-sm font-bold">
            <Sliders className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
            Attendance Threshold (%)
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={50}
              max={100}
              aria-label="Attendance threshold percentage"
              value={thresholdInput ?? String(data?.threshold ?? 75)}
              onChange={(e) => {
                setThresholdInput(e.target.value);
                setSavedMsg(false);
              }}
              className="min-h-10 w-24 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm tabular-nums"
            />
            <button
              type="button"
              onClick={() =>
                thresholdMutation.mutate(Number(thresholdInput ?? data?.threshold ?? 75))
              }
              className="min-h-10 rounded-xl bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
            >
              Save Threshold
            </button>
          </div>
          {savedMsg && (
            <p className="flex items-center gap-1.5 text-xs text-emerald-500">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Updated attendance threshold.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 p-4 text-xs text-[var(--text-secondary)] space-y-1">
          <div className="font-semibold text-[var(--text-primary)]">
            Honesty &amp; Architecture Notes
          </div>
          <p>• No automatic bank/UPI integration; expenses use manual, CSV, or redacted SMS input.</p>
          <p>
            • Web location only works while the app is open (no background tracking) and only prepares
            suggested entries.
          </p>
          <p>• All seeded data is clearly labeled &ldquo;Demo data&rdquo;.</p>
        </div>
      </section>
    </div>
  );
}
