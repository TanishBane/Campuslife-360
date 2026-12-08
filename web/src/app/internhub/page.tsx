"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowUpDown,
  BadgeCheck,
  CheckCircle2,
  Info,
  RefreshCw,
  Search,
  SearchX,
  X,
} from "lucide-react";
import { useState } from "react";
import { ListingCard } from "@/components/internhub/ListingCard";
import { ListingReportDialog } from "@/components/internhub/ListingReportDialog";
import { VerificationBadge } from "@/components/internhub/VerificationBadge";
import {
  Card,
  CardContent,
  DemoDataBadge,
  EmptyState,
  SectionHeader,
  SkeletonCard,
  StatusPill,
} from "@/components/shared";
import type { InternListingView, VerificationState } from "@/db/repositories/internhub.repo";

interface InternHubPayload {
  studentSkills: string[];
  verificationLegend: Record<VerificationState, { label: string; description: string }>;
  listings: InternListingView[];
}

export default function InternHubPage() {
  const queryClient = useQueryClient();
  const [verificationFilter, setVerificationFilter] = useState<"all" | VerificationState>("all");
  const [workModeFilter, setWorkModeFilter] = useState<"all" | "Remote" | "Hybrid" | "On-site">(
    "all"
  );
  const [minStipend, setMinStipend] = useState<"all" | "paid" | "15k">("all");
  const [skillFilter, setSkillFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"match" | "stipend" | "deadline">("match");
  const [search, setSearch] = useState("");
  const [showLegend, setShowLegend] = useState(false);

  const [reportTarget, setReportTarget] = useState<InternListingView | null>(null);
  const [reportReason, setReportReason] = useState(
    "Requests upfront fee or suspicious contact email"
  );
  const [reportBanner, setReportBanner] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<InternHubPayload>({
    queryKey: ["internhub-listings"],
    queryFn: async () => {
      const res = await fetch("/api/internhub");
      if (!res.ok) throw new Error("Failed to load InternHub listings");
      return res.json();
    },
  });

  const reportMutation = useMutation({
    mutationFn: async (payload: { listingId: number; reason: string }) => {
      const res = await fetch("/api/internhub", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Could not submit listing report. Please retry.");
      return res.json();
    },
    onSuccess: (next) => {
      queryClient.setQueryData(["internhub-listings"], next);
      setReportBanner(
        `Report recorded for "${reportTarget?.title ?? "listing"}" — moved to Flagged for review.`
      );
      setReportTarget(null);
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading internship listings">
        <SkeletonCard lines={3} hasHeader />
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard lines={4} hasHeader hasMetric />
          <SkeletonCard lines={4} hasHeader hasMetric />
          <SkeletonCard lines={4} hasHeader hasMetric />
          <SkeletonCard lines={4} hasHeader hasMetric />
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
              Unable to load Verified InternHub
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Could not fetch demo internship listings.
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

  const stateCounts = {
    additional_verified: data.listings.filter((l) => l.verificationState === "additional_verified")
      .length,
    basic_checked: data.listings.filter((l) => l.verificationState === "basic_checked").length,
    verification_pending: data.listings.filter(
      (l) => l.verificationState === "verification_pending"
    ).length,
    flagged_for_review: data.listings.filter((l) => l.verificationState === "flagged_for_review")
      .length,
  };

  const filtered = data.listings
    .filter((l) => {
      if (verificationFilter !== "all" && l.verificationState !== verificationFilter) return false;
      if (workModeFilter !== "all" && l.workMode.toLowerCase() !== workModeFilter.toLowerCase()) {
        return false;
      }
      if (minStipend === "paid" && l.stipendInr <= 0) return false;
      if (minStipend === "15k" && l.stipendInr < 15000) return false;
      if (skillFilter && !l.skills.some((s) => s.toLowerCase() === skillFilter.toLowerCase())) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          l.title.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q) ||
          l.recruiterName.toLowerCase().includes(q) ||
          l.location.toLowerCase().includes(q) ||
          l.eligibility.toLowerCase().includes(q) ||
          l.skills.some((s) => s.toLowerCase().includes(q))
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "stipend") return b.stipendInr - a.stipendInr;
      if (sortBy === "deadline") return a.deadline.localeCompare(b.deadline);
      const aFlagged = a.verificationState === "flagged_for_review" ? 1 : 0;
      const bFlagged = b.verificationState === "flagged_for_review" ? 1 : 0;
      if (aFlagged !== bFlagged) return aFlagged - bFlagged;
      return b.matchScore - a.matchScore;
    });

  const hasActiveFilters =
    verificationFilter !== "all" ||
    workModeFilter !== "all" ||
    minStipend !== "all" ||
    skillFilter !== null ||
    search.trim().length > 0;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <header className="space-y-5 border-b border-[var(--border-subtle)] pb-6">
        <SectionHeader
          as="h1"
          eyebrow="Verified InternHub"
          accentColor="var(--feat-internhub)"
          title="Student Internship Directory"
          description={`${data.listings.length} demonstration listings matched against your Career Profile skills. Zero real recruiter partnerships claimed; inspect verification states and scrutiny flags before applying.`}
          badge={
            <div className="flex flex-wrap items-center gap-2">
              <DemoDataBadge label="Demo listings only" />
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-600/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium leading-none text-emerald-800 dark:text-[#34d399]">
                <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Zero-Fee Policy
              </span>
              <StatusPill
                status="watch"
                label={`${stateCounts.flagged_for_review} flagged for scrutiny`}
              />
            </div>
          }
          action={
            <button
              type="button"
              aria-expanded={showLegend}
              onClick={() => setShowLegend((v) => !v)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)]"
            >
              <Info className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
              <span>{showLegend ? "Hide Verification Guide" : "How Verification Works"}</span>
            </button>
          }
        />

          {/* Transparent Verification State Legend */}
          {showLegend && (
            <div className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:grid-cols-2 lg:grid-cols-4">
              {(Object.keys(data.verificationLegend) as VerificationState[]).map((stateKey) => {
                const entry = data.verificationLegend[stateKey];
                return (
                  <div key={stateKey} className="space-y-1.5 text-xs">
                    <VerificationBadge state={stateKey} label={entry.label} />
                    <p className="leading-relaxed text-[var(--text-secondary)]">
                      {entry.description}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Profile Skill Quick Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Filter by your skills:
            </span>
            <button
              type="button"
              onClick={() => setSkillFilter(null)}
              className={`min-h-8 rounded-md px-2.5 text-xs font-medium transition ${
                skillFilter === null
                  ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              }`}
            >
              All skills
            </button>
            {data.studentSkills.map((sk) => (
              <button
                key={sk}
                type="button"
                aria-pressed={skillFilter === sk}
                onClick={() => setSkillFilter((prev) => (prev === sk ? null : sk))}
                className={`min-h-8 rounded-md px-2.5 text-xs font-medium transition ${
                  skillFilter === sk
                    ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {sk}
              </button>
            ))}
          </div>

          {/* Search & Multi-Facet Filter Bar */}
          <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-4 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]"
                aria-hidden="true"
              />
              <input
                aria-label="Search role, company, location, recruiter, or skill"
                placeholder="Search role, company, skill, location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:col-span-8 lg:justify-end">
              <label className="sr-only" htmlFor="internhub-verification-filter">
                Filter by verification state
              </label>
              <select
                id="internhub-verification-filter"
                value={verificationFilter}
                onChange={(e) =>
                  setVerificationFilter(e.target.value as "all" | VerificationState)
                }
                className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs font-medium text-[var(--text-primary)]"
              >
                <option value="all">All states ({data.listings.length})</option>
                <option value="additional_verified">
                  Additional verification ({stateCounts.additional_verified})
                </option>
                <option value="basic_checked">
                  Basic info checked ({stateCounts.basic_checked})
                </option>
                <option value="verification_pending">
                  Verification pending ({stateCounts.verification_pending})
                </option>
                <option value="flagged_for_review">
                  Flagged for review ({stateCounts.flagged_for_review})
                </option>
              </select>

              <label className="sr-only" htmlFor="internhub-workmode-filter">
                Filter by work mode
              </label>
              <select
                id="internhub-workmode-filter"
                value={workModeFilter}
                onChange={(e) =>
                  setWorkModeFilter(e.target.value as "all" | "Remote" | "Hybrid" | "On-site")
                }
                className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs font-medium text-[var(--text-primary)]"
              >
                <option value="all">Any work mode</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>

              <label className="sr-only" htmlFor="internhub-stipend-filter">
                Filter by stipend
              </label>
              <select
                id="internhub-stipend-filter"
                value={minStipend}
                onChange={(e) => setMinStipend(e.target.value as "all" | "paid" | "15k")}
                className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs font-medium text-[var(--text-primary)]"
              >
                <option value="all">Any stipend</option>
                <option value="paid">Paid only</option>
                <option value="15k">₹15,000+ / mo</option>
              </select>

              <button
                type="button"
                onClick={() =>
                  setSortBy((s) =>
                    s === "match" ? "stipend" : s === "stipend" ? "deadline" : "match"
                  )
                }
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                <span>
                  Sort:{" "}
                  {sortBy === "match"
                    ? "Best Match"
                    : sortBy === "stipend"
                      ? "Highest Stipend"
                      : "Soonest Deadline"}
                </span>
              </button>
            </div>
          </div>
      </header>

      {reportBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-[#34d399]"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {reportBanner}
          </span>
          <button
            type="button"
            aria-label="Dismiss report confirmation"
            onClick={() => setReportBanner(null)}
            className="rounded-md p-1 hover:bg-emerald-500/15"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <span className="tabular-nums">
          Showing <strong className="text-[var(--text-primary)]">{filtered.length}</strong> of{" "}
          {data.listings.length} demo listings
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setVerificationFilter("all");
              setWorkModeFilter("all");
              setMinStipend("all");
              setSkillFilter(null);
            }}
            className="font-medium text-[var(--accent-bg)] hover:underline"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Results Grid or Empty Search State */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No demo listings match your filters"
          description="Try clearing your search query or broadening verification, work mode, or stipend filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setVerificationFilter("all");
                setWorkModeFilter("all");
                setMinStipend("all");
                setSkillFilter(null);
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 text-xs font-semibold text-[var(--accent-fg)]"
            >
              Clear All Filters
            </button>
          }
        />
      ) : (
        <section aria-label="Internship listings" className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <ListingCard
              key={item.id}
              item={item}
              onReport={(target) => {
                reportMutation.reset();
                setReportTarget(target);
              }}
            />
          ))}
        </section>
      )}

      <ListingReportDialog
        target={reportTarget}
        reason={reportReason}
        onReasonChange={setReportReason}
        onClose={() => setReportTarget(null)}
        onSubmit={() =>
          reportTarget &&
          reportMutation.mutate({ listingId: reportTarget.id, reason: reportReason })
        }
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
