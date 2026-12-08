"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Download,
  Eye,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  Card,
  CardContent,
  PrototypeBadge,
  SectionHeader,
  SkeletonCard,
} from "@/components/shared";
import type { PrivacyDashboardData } from "@/db/repositories/privacy.repo";

const DOMAIN_META: Record<
  string,
  { title: string; subtitle: string; tableNote: string }
> = {
  location: {
    title: "Location & Attendance Signals",
    subtitle:
      "Foreground-only browser GPS checks during scheduled classes (never tracks in the background and never claims proof of classroom presence).",
    tableNote: "Domain A · attendance_entries & location_signals",
  },
  finance: {
    title: "Finance, Expenses & Campus Split",
    subtitle:
      "Manual, CSV, and SMS-parsed expenses (account numbers and balances are redacted before storage — no automatic bank access).",
    tableNote: "Domain B · expenses & split_groups",
  },
  career_sharing: {
    title: "Career Profile & Recruiter Sharing",
    subtitle:
      "Controls whether opted-in Career Profile fields can appear in the isolated recruiter view.",
    tableNote: "Domain C · career_profiles (share_* flags only)",
  },
};

export default function PrivacyPage() {
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletedNotice, setDeletedNotice] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery<PrivacyDashboardData>({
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
      if (!res.ok) throw new Error("Could not update privacy setting. Please retry.");
      return res.json();
    },
    onSuccess: (res) => {
      if (res.deleted) {
        setDeletedNotice(true);
        setConfirmDelete(false);
      } else {
        setDeletedNotice(false);
        queryClient.setQueryData(["privacy-dashboard"], res);
      }
      queryClient.invalidateQueries();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading privacy center">
        <SkeletonCard lines={3} hasHeader />
        <div className="grid gap-5 lg:grid-cols-2">
          <SkeletonCard lines={4} hasHeader />
          <SkeletonCard lines={4} hasHeader />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card role="alert">
        <CardContent className="py-10 text-center space-y-4">
          <AlertCircle className="mx-auto h-7 w-7 text-rose-500" aria-hidden="true" />
          <div>
            <h1 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Unable to load Privacy Center
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Could not fetch domain consent records and recruiter share settings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </CardContent>
      </Card>
    );
  }

  const recruiterShareFields = [
    {
      key: "shareHeadline" as const,
      column: "share_headline",
      label: "Share Headline",
      active: data.recruiterShare.shareHeadline,
    },
    {
      key: "shareSkills" as const,
      column: "share_skills",
      label: "Share Skills",
      active: data.recruiterShare.shareSkills,
    },
    {
      key: "shareProjects" as const,
      column: "share_projects",
      label: "Share Projects",
      active: data.recruiterShare.shareProjects,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardContent className="space-y-5">
          <SectionHeader
            as="h1"
            eyebrow="Privacy & Isolation"
            title="Privacy & Domain Separation Center"
            description="Attendance/Location, Finance/Splits, and Career Profiles live in separated database tables. Manage consents, inspect exact recruiter-visible payloads, export JSON, or wipe data anytime."
            badge={<PrototypeBadge />}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/settings"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Settings
                </Link>
                <a
                  href="/api/privacy?export=json"
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-95"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Export JSON
                </a>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-rose-500/40 bg-[var(--bg-card)] px-3.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-500/10 dark:text-[#fb7185]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete My Data
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-1">
                    <button
                      type="button"
                      disabled={mutation.isPending}
                      onClick={() => mutation.mutate({ action: "delete_all" })}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      {mutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Confirm Wipe
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-9 rounded-md px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            }
          />

          {/* 3-Domain Isolation Visual Strip */}
          <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                Domain A · Academic &amp; GPS
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                Isolated from Finance &amp; Recruiters. Foreground-only checks.
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Wallet className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                Domain B · Finance &amp; Splits
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                Isolated from Academics &amp; Recruiters. SMS numbers redacted.
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Database className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                Domain C · Career Profile
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                Only columns with <code className="font-mono">share_* = true</code> reach
                recruiters.
              </p>
            </div>
          </div>

          {deletedNotice && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-[#34d399]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              All local student data wiped. Use Demo Mode &rarr; Load Seed Data to restore demo.
            </div>
          )}

          {mutation.isError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-[#fb7185]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {(mutation.error as Error)?.message ?? "Privacy update failed."}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Domain Consents */}
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Domain Consents &amp; Retention
              </h2>
            </div>

            <div className="space-y-3">
              {data.consents.map((c) => {
                const meta = DOMAIN_META[c.domain] ?? {
                  title: c.domain.replace("_", " "),
                  subtitle: c.retentionSummary,
                  tableNote: c.domain,
                };
                return (
                  <div
                    key={c.domain}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-display text-sm font-semibold text-[var(--text-primary)]">
                          {meta.title}
                        </div>
                        <div className="text-[11px] font-medium text-[var(--text-tertiary)]">
                          {meta.tableNote}
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={c.granted}
                        aria-label={`Toggle consent for ${meta.title}`}
                        disabled={mutation.isPending}
                        onClick={() =>
                          mutation.mutate({
                            action: "toggle_consent",
                            domain: c.domain,
                            granted: !c.granted,
                          })
                        }
                        className={`inline-flex min-h-10 min-w-24 shrink-0 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition ${
                          c.granted
                            ? "border-emerald-600/30 bg-emerald-500/15 text-emerald-800 dark:text-[#34d399]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {c.granted ? "Enabled" : "Disabled"}
                      </button>
                    </div>

                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {meta.subtitle}
                    </p>
                    <p className="text-[11px] text-[var(--text-tertiary)]">
                      Retention: {c.retentionSummary}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Isolated Recruiter Preview */}
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Isolated Recruiter View (<code className="font-mono text-sm">share_*</code> only)
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Recruiter-facing views read ONLY <code className="font-mono">career_profiles</code>{" "}
              columns where <code className="font-mono">share_* = true</code>. Attendance,
              location signals, and UPI/split records are never exposed.
            </p>

            <div className="space-y-2.5">
              {recruiterShareFields.map(({ key, column, label, active }) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">{label}</div>
                    <div className="font-mono text-[11px] text-[var(--text-tertiary)]">
                      {column}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={active}
                    aria-label={`${label} (${column})`}
                    disabled={mutation.isPending}
                    onClick={() =>
                      mutation.mutate({
                        action: "toggle_recruiter_field",
                        [key]: !active,
                      })
                    }
                    className={`inline-flex min-h-10 min-w-20 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--accent-bg)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {active ? "Shared" : "Hidden"}
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Lock className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                Live Recruiter-Visible Payload
              </div>
              <div>
                <strong className="text-[var(--text-primary)]">Headline:</strong>{" "}
                {data.recruiterPreview.headline ?? (
                  <em className="text-[var(--text-tertiary)]">Hidden (share_headline = false)</em>
                )}
              </div>
              <div>
                <strong className="text-[var(--text-primary)]">Skills:</strong>{" "}
                {data.recruiterPreview.skills?.join(", ") ?? (
                  <em className="text-[var(--text-tertiary)]">Hidden (share_skills = false)</em>
                )}
              </div>
              <div>
                <strong className="text-[var(--text-primary)]">Projects:</strong>{" "}
                {data.recruiterPreview.projects ? (
                  data.recruiterPreview.projects.map((p) => p.title).join(" • ")
                ) : (
                  <em className="text-[var(--text-tertiary)]">Hidden (share_projects = false)</em>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 text-[11px] text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Never Exposed to Recruiters:</strong>{" "}
              Subject attendance %, leave simulations, location signals, UPI expenses, and Campus
              Split balances.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
