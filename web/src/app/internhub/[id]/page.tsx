"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  GraduationCap,
  Laptop,
  Mail,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ListingReportDialog } from "@/components/internhub/ListingReportDialog";
import { VerificationBadge } from "@/components/internhub/VerificationBadge";
import {
  Card,
  CardContent,
  DemoDataBadge,
  SkeletonCard,
  StatusPill,
} from "@/components/shared";
import type { InternListingView, VerificationState } from "@/db/repositories/internhub.repo";

interface InternListingDetailPayload {
  studentSkills: string[];
  verificationLegend: Record<VerificationState, { label: string; description: string }>;
  listing: InternListingView;
}

export default function InternHubDetailPage() {
  const params = useParams<{ id: string }>();
  const listingId = Number(params?.id);
  const queryClient = useQueryClient();

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(
    "Requests upfront fee or suspicious contact email"
  );
  const [reportSavedMsg, setReportSavedMsg] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<InternListingDetailPayload>({
    queryKey: ["internhub-listing", listingId],
    enabled: Number.isInteger(listingId) && listingId > 0,
    queryFn: async () => {
      const res = await fetch(`/api/internhub/${listingId}`);
      if (!res.ok) throw new Error("Internship listing not found");
      return res.json();
    },
  });

  const reportMutation = useMutation({
    mutationFn: async (reason: string) => {
      const res = await fetch("/api/internhub", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, reason }),
      });
      if (!res.ok) throw new Error("Could not submit report. Please retry.");
      return res.json();
    },
    onSuccess: () => {
      setReportOpen(false);
      setReportSavedMsg("Report submitted — listing verification status updated.");
      queryClient.invalidateQueries({ queryKey: ["internhub-listing", listingId] });
      queryClient.invalidateQueries({ queryKey: ["internhub-listings"] });
    },
  });

  if (!Number.isInteger(listingId) || listingId <= 0) {
    return (
      <Card>
        <CardContent className="py-10 text-center space-y-4">
          <AlertCircle className="mx-auto h-7 w-7 text-rose-500" aria-hidden="true" />
          <p className="font-display text-base font-semibold">Invalid listing ID</p>
          <Link
            href="/internhub"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to InternHub
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading listing details">
        <SkeletonCard lines={4} hasHeader />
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
              Listing not found
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              This demo internship listing could not be loaded.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/internhub"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-xs font-semibold text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to InternHub
            </Link>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { listing, verificationLegend } = data;
  const isFlagged =
    listing.riskFlags.length > 0 || listing.verificationState === "flagged_for_review";

  return (
    <div className="space-y-6">
      {/* Breadcrumb / Back Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/internhub"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>All Internships</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            reportMutation.reset();
            setReportOpen(true);
          }}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-rose-500/35 bg-[var(--bg-card)] px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/10 dark:text-[#fb7185]"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Report for Scrutiny</span>
          {listing.reportCount > 0 && (
            <span className="tabular-nums">({listing.reportCount})</span>
          )}
        </button>
      </div>

      {reportSavedMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-[#34d399]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{reportSavedMsg}</span>
        </div>
      )}

      {/* Hero Summary Card */}
      <Card>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <DemoDataBadge label="Demo listing — no real recruiter partnership" />
            <VerificationBadge
              state={listing.verificationState}
              label={listing.verificationLabel}
              size="md"
            />
            {listing.requiresFee ? (
              <StatusPill status="danger" label="Fee Requested" size="md" />
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-600/20 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium leading-none text-emerald-800 dark:text-[#34d399]">
                <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Zero-Fee Policy Compliant
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                {listing.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                  <Building2 className="h-3.5 w-3.5 text-[var(--text-tertiary)]" aria-hidden="true" />
                  {listing.company} ({listing.companyDomain})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[var(--text-tertiary)]" aria-hidden="true" />
                  {listing.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Laptop className="h-3.5 w-3.5 text-[var(--text-tertiary)]" aria-hidden="true" />
                  {listing.workMode}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-right">
              <div className="text-[11px] font-medium text-[var(--text-secondary)]">Stipend</div>
              <div className="font-display text-lg font-bold tabular-nums text-[var(--text-primary)]">
                {listing.stipendLabel}
              </div>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {listing.description}
          </p>

          {/* Key Facts Grid */}
          <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
              <div className="flex items-center gap-1.5 text-[var(--text-tertiary)]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Duration
              </div>
              <div className="mt-1 font-semibold text-[var(--text-primary)]">
                {listing.durationLabel}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
              <div className="flex items-center gap-1.5 text-[var(--text-tertiary)]">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                Application Deadline
              </div>
              <div className="mt-1 font-semibold tabular-nums text-[var(--text-primary)]">
                {listing.deadline}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
              <div className="flex items-center gap-1.5 text-[var(--text-tertiary)]">
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                Eligibility
              </div>
              <div className="mt-1 font-semibold text-[var(--text-primary)]">
                {listing.eligibility}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
              <div className="flex items-center gap-1.5 text-[var(--text-tertiary)]">
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Recruiter Contact
              </div>
              <div className="mt-1 font-semibold text-[var(--text-primary)]">
                {listing.recruiterName}
              </div>
              <div className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[var(--text-secondary)]">
                <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{listing.contactEmail}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Explainable Skill Match */}
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Explainable Skill Match
                </h2>
              </div>
              <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold tabular-nums text-[var(--accent-soft-fg)]">
                {listing.matchScore}% match
              </span>
            </div>

            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]"
              role="progressbar"
              aria-label={`Skill match ${listing.matchScore} percent`}
              aria-valuenow={listing.matchScore}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-[var(--accent-bg)]"
                style={{ width: `${Math.max(4, Math.min(100, listing.matchScore))}%` }}
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[var(--text-primary)]">Match Rationale</div>
              <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                {listing.matchReasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
              <div className="text-xs font-medium text-[var(--text-primary)]">
                Required Skills ({listing.matchedSkills.length} of {listing.skills.length} matched)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {listing.skills.map((sk) => {
                  const matched = listing.matchedSkills.includes(sk);
                  return (
                    <span
                      key={sk}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                        matched
                          ? "border border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-[#34d399]"
                          : "bg-[var(--bg-muted)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {matched && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      {sk}
                    </span>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transparent Verification & Scrutiny Breakdown */}
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Verification &amp; Scrutiny Status
                </h2>
              </div>
              <VerificationBadge
                state={listing.verificationState}
                label={listing.verificationLabel}
              />
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {listing.verificationDescription}
            </p>

            {isFlagged ? (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-rose-700 dark:text-[#fb7185]">
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Flags needing scrutiny ({listing.riskFlags.length})
                </div>
                {listing.riskFlags.length > 0 ? (
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-rose-800 dark:text-rose-200">
                    {listing.riskFlags.map((flag, idx) => (
                      <li key={idx}>{flag}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-rose-800 dark:text-rose-200">
                    Community reports flagged this listing for review ({listing.reportCount} report
                    {listing.reportCount === 1 ? "" : "s"}).
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
                No heuristic red flags found in this demo entry. Automated checks never guarantee a
                listing is risk-free — verify official company domains before sharing documents.
              </div>
            )}

            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
                Verification States Reference
              </div>
              <div className="space-y-2">
                {(Object.keys(verificationLegend) as VerificationState[]).map((key) => {
                  const active = key === listing.verificationState;
                  return (
                    <div
                      key={key}
                      className={`rounded-lg border p-2.5 text-xs ${
                        active
                          ? "border-[var(--border-strong)] bg-[var(--bg-elevated)]"
                          : "border-[var(--border-subtle)] opacity-75"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <VerificationBadge state={key} label={verificationLegend[key].label} />
                        {active && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-bg)]">
                            Current
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {verificationLegend[key].description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <ListingReportDialog
        target={reportOpen ? listing : null}
        reason={reportReason}
        onReasonChange={setReportReason}
        onClose={() => setReportOpen(false)}
        onSubmit={() => reportMutation.mutate(reportReason)}
        isPending={reportMutation.isPending}
        errorMessage={
          reportMutation.isError
            ? (reportMutation.error as Error)?.message ?? "Report failed"
            : null
        }
      />
    </div>
  );
}
