"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, BadgeCheck, Flag, Search, ShieldAlert, X } from "lucide-react";
import { useState } from "react";
import { DemoDataBadge } from "@/components/shared/Badges";
import type { InternListingView } from "@/db/repositories/internhub.repo";

export default function InternHubPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"all" | "clean" | "flagged">("all");
  const [search, setSearch] = useState("");
  const [reportTarget, setReportTarget] = useState<InternListingView | null>(null);
  const [reportReason, setReportReason] = useState("Requests upfront fee or suspicious contact email");

  const { data, isLoading } = useQuery<{
    studentSkills: string[];
    listings: InternListingView[];
  }>({
    queryKey: ["internhub-listings"],
    queryFn: async () => {
      const res = await fetch("/api/internhub");
      if (!res.ok) throw new Error("Failed to load InternHub");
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
      if (!res.ok) throw new Error("Report failed");
      return res.json();
    },
    onSuccess: (next) => {
      queryClient.setQueryData(["internhub-listings"], next);
      setReportTarget(null);
    },
  });

  if (isLoading || !data) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[var(--bg-card)]" />;
  }

  const filtered = data.listings.filter((l) => {
    if (filter === "clean" && l.riskFlags.length > 0) return false;
    if (filter === "flagged" && l.riskFlags.length === 0) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        l.title.toLowerCase().includes(q) ||
        l.company.toLowerCase().includes(q) ||
        l.skills.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const flaggedTotal = data.listings.filter((l) => l.riskFlags.length > 0).length;

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center gap-2">
          <DemoDataBadge />
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-[#34d399]">
            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Zero-Fee Listing Policy
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            Flags indicate items needing scrutiny — no check guarantees safety
          </span>
        </div>

        <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Verified InternHub
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {data.listings.length} clearly fake demo listings matched to your profile skills (
          {data.studentSkills.slice(0, 5).join(", ")}). {flaggedTotal} listings carry risk flags.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-60 flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
              aria-hidden="true"
            />
            <input
              aria-label="Search internships"
              placeholder="Search role, company, or skill..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] pl-9 pr-3 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl bg-[var(--bg-muted)] p-1">
            {(
              [
                ["all", `All (${data.listings.length})`],
                ["clean", `No Flags (${data.listings.length - flaggedTotal})`],
                ["flagged", `Flagged (${flaggedTotal})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`min-h-9 rounded-lg px-3 text-xs font-semibold ${
                  filter === id
                    ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {filtered.map((item) => {
          const isFlagged = item.riskFlags.length > 0;
          return (
            <article
              key={item.id}
              className={`glass-card flex flex-col justify-between rounded-3xl p-5 ${
                isFlagged ? "border-rose-500/40" : ""
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <DemoDataBadge />
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--accent-soft-fg)]">
                        {item.matchScore}% skill match
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-lg font-bold">{item.title}</h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {item.company} • {item.location} • {item.stipendLabel}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs text-[var(--text-secondary)]">{item.description}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.skills.map((sk) => {
                    const matched = item.matchedSkills.includes(sk);
                    return (
                      <span
                        key={sk}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          matched
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-[#34d399]"
                            : "bg-[var(--bg-muted)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {sk}
                      </span>
                    );
                  })}
                </div>

                {isFlagged && (
                  <div className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-rose-700 dark:text-[#fb7185]">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      Flags needing scrutiny ({item.riskFlags.length})
                    </div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-rose-700/90 dark:text-rose-200">
                      {item.riskFlags.map((flag, idx) => (
                        <li key={idx}>{flag}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
                <span className="truncate">{item.contactEmail}</span>
                <button
                  type="button"
                  onClick={() => setReportTarget(item)}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-1 font-medium hover:bg-[var(--bg-muted)]"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  Report {item.reportCount > 0 ? `(${item.reportCount})` : ""}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <Dialog.Root open={!!reportTarget} onOpenChange={(o) => !o && setReportTarget(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-md -translate-y-1/2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <Dialog.Title className="font-display text-lg font-bold">Report Listing</Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" aria-label="Close" className="p-1">
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {reportTarget?.title} at {reportTarget?.company}
            </p>
            <textarea
              rows={3}
              aria-label="Reason for reporting"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="mt-3 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-xs"
            />
            <button
              type="button"
              onClick={() =>
                reportTarget &&
                reportMutation.mutate({ listingId: reportTarget.id, reason: reportReason })
              }
              className="mt-4 min-h-11 w-full rounded-xl bg-rose-500 text-sm font-semibold text-white"
            >
              Submit Report
            </button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
