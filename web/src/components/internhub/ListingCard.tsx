"use client";

import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Calendar,
  Check,
  Clock,
  Flag,
  Laptop,
  MapPin,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardFooter, DemoDataBadge, StatusPill } from "@/components/shared";
import type { InternListingView } from "@/db/repositories/internhub.repo";
import { VerificationBadge } from "./VerificationBadge";

interface ListingCardProps {
  item: InternListingView;
  onReport: (item: InternListingView) => void;
}

export function ListingCard({ item, onReport }: ListingCardProps) {
  const isFlagged = item.riskFlags.length > 0 || item.verificationState === "flagged_for_review";

  return (
    <Card
      interactive
      className={`flex flex-col justify-between ${
        isFlagged ? "border-rose-500/35 bg-rose-500/[0.02]" : ""
      }`}
    >
      <CardContent className="space-y-3.5">
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <DemoDataBadge />
            <VerificationBadge state={item.verificationState} label={item.verificationLabel} />
            {item.requiresFee ? (
              <StatusPill status="danger" label="Fee Requested" />
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-600/20 bg-emerald-500/10 px-2 py-1 text-xs font-medium leading-none text-emerald-800 dark:text-[#34d399]">
                <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Zero-Fee
              </span>
            )}
          </div>

          <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--accent-soft-fg)]">
            {item.matchScore}% match
          </span>
        </div>

        {/* Title & Metadata */}
        <div>
          <Link
            href={`/internhub/${item.id}`}
            className="group inline-flex items-center gap-1.5 font-display text-base font-semibold tracking-tight text-[var(--text-primary)] hover:text-[var(--accent-bg)]"
          >
            <span>{item.title}</span>
            <ArrowRight
              className="h-3.5 w-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
              aria-hidden="true"
            />
          </Link>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
              <Building2 className="h-3.5 w-3.5 text-[var(--text-tertiary)]" aria-hidden="true" />
              {item.company}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[var(--text-tertiary)]" aria-hidden="true" />
              {item.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Laptop className="h-3.5 w-3.5 text-[var(--text-tertiary)]" aria-hidden="true" />
              {item.workMode}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold tabular-nums text-[var(--text-primary)]">
              {item.stipendLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-[var(--text-tertiary)]" aria-hidden="true" />
              {item.durationLabel}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="h-3 w-3 text-[var(--text-tertiary)]" aria-hidden="true" />
              Apply by {item.deadline}
            </span>
          </div>
        </div>

        {/* Explainable Match */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
              <Sparkles className="h-3 w-3 text-[var(--accent-bg)]" aria-hidden="true" />
              Why this matches
            </span>
            <span className="tabular-nums text-[var(--text-tertiary)]">
              {item.matchedSkills.length}/{item.skills.length} skills
            </span>
          </div>
          <div
            className="h-1 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]"
            role="progressbar"
            aria-label={`Skill match ${item.matchScore} percent`}
            aria-valuenow={item.matchScore}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-[var(--accent-bg)]"
              style={{ width: `${Math.max(4, Math.min(100, item.matchScore))}%` }}
            />
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {item.matchReasons[0]}
          </p>
        </div>

        {/* Skills */}
        <div className="flex flex-wrap gap-1.5">
          {item.skills.map((sk) => {
            const matched = item.matchedSkills.includes(sk);
            return (
              <span
                key={sk}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  matched
                    ? "border border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-[#34d399]"
                    : "bg-[var(--bg-muted)] text-[var(--text-secondary)]"
                }`}
              >
                {matched && <Check className="h-3 w-3" aria-hidden="true" />}
                {sk}
              </span>
            );
          })}
        </div>

        {/* Eligibility & Recruiter */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
          <span className="truncate">Eligibility: {item.eligibility}</span>
          <span className="inline-flex items-center gap-1 truncate">
            <UserCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
            {item.recruiterName}
          </span>
        </div>

        {/* Flags needing scrutiny */}
        {isFlagged && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-rose-700 dark:text-[#fb7185]">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              Flags needing scrutiny ({item.riskFlags.length})
            </div>
            {item.riskFlags.length > 0 && (
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-rose-800 dark:text-rose-200">
                {item.riskFlags.map((flag, idx) => (
                  <li key={idx}>{flag}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>

      <CardFooter className="bg-[var(--bg-elevated)]/40">
        <Link
          href={`/internhub/${item.id}`}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-95"
        >
          <span>View Details</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={() => onReport(item)}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
        >
          <Flag className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
          <span>Report</span>
          {item.reportCount > 0 && (
            <span className="tabular-nums text-[var(--text-secondary)]">({item.reportCount})</span>
          )}
        </button>
      </CardFooter>
    </Card>
  );
}
