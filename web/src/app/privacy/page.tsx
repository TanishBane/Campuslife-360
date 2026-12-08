"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Eye, Lock, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { PrototypeBadge } from "@/components/shared/Badges";
import type { PrivacyDashboardData } from "@/db/repositories/privacy.repo";

export default function PrivacyPage() {
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletedNotice, setDeletedNotice] = useState(false);

  const { data, isLoading } = useQuery<PrivacyDashboardData>({
    queryKey: ["privacy-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/privacy");
      if (!res.ok) throw new Error("Failed to load privacy settings");
      return res.json();
    },
  });

  const mutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await fetch("/api/privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Privacy update failed");
      return res.json();
    },
    onSuccess: (res) => {
      if (res.deleted) {
        setDeletedNotice(true);
        setConfirmDelete(false);
      } else {
        queryClient.setQueryData(["privacy-dashboard"], res);
      }
      queryClient.invalidateQueries();
    },
  });

  if (isLoading || !data) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[var(--bg-card)]" />;
  }

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <PrototypeBadge />
            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Privacy Center
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Attendance/Location, Finance/Splits, and Career Profiles are stored in separated
              domains. Control your consents, export JSON, or wipe your data anytime.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/api/privacy?export=json"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export My Data (JSON)
            </a>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-500/40 px-4 py-2 text-sm font-semibold text-rose-600 dark:text-[#fb7185]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete My Data
              </button>
            ) : (
              <button
                type="button"
                onClick={() => mutation.mutate({ action: "delete_all" })}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Confirm Permanent Wipe
              </button>
            )}
          </div>
        </div>
        {deletedNotice && (
          <p className="mt-3 text-xs font-semibold text-emerald-500">
            All local student data wiped. Use Demo Mode &rarr; Load Seed Data to restore demo.
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Domain Consents */}
        <section className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[var(--accent-bg)]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold">Domain Consents &amp; Retention</h2>
          </div>

          <div className="space-y-3">
            {data.consents.map((c) => (
              <div
                key={c.domain}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-sm font-bold capitalize">
                    {c.domain.replace("_", " ")}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={c.granted}
                    onClick={() =>
                      mutation.mutate({
                        action: "toggle_consent",
                        domain: c.domain,
                        granted: !c.granted,
                      })
                    }
                    className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition ${
                      c.granted
                        ? "bg-emerald-500/20 text-emerald-700 dark:text-[#34d399]"
                        : "bg-[var(--bg-muted)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {c.granted ? "Enabled" : "Disabled"}
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{c.retentionSummary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Isolated Recruiter Preview */}
        <section className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-[var(--accent-bg)]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold">Isolated Recruiter View</h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Recruiters can read ONLY the Career Profile fields you toggle on below—never your
            attendance, location, or financial records.
          </p>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ["shareHeadline", "Share Headline", data.recruiterShare.shareHeadline],
                ["shareSkills", "Share Skills", data.recruiterShare.shareSkills],
                ["shareProjects", "Share Projects", data.recruiterShare.shareProjects],
              ] as const
            ).map(([key, label, active]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  mutation.mutate({
                    action: "toggle_recruiter_field",
                    [key]: !active,
                  })
                }
                className={`min-h-9 rounded-xl border px-3 text-xs font-semibold ${
                  active
                    ? "border-[var(--accent-bg)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]"
                    : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {label}: {active ? "ON" : "OFF"}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Live Recruiter-Visible Payload
            </div>
            <div>
              <strong>Headline:</strong>{" "}
              {data.recruiterPreview.headline ?? <em className="text-[var(--text-secondary)]">Hidden</em>}
            </div>
            <div>
              <strong>Skills:</strong>{" "}
              {data.recruiterPreview.skills?.join(", ") ?? (
                <em className="text-[var(--text-secondary)]">Hidden</em>
              )}
            </div>
            <div>
              <strong>Projects:</strong>{" "}
              {data.recruiterPreview.projects
                ? data.recruiterPreview.projects.map((p) => p.title).join(" • ")
                : "Hidden"}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
