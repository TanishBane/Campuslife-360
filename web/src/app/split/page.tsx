"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import confetti from "canvas-confetti";
import { AlertCircle, Plus, Receipt, RefreshCw, Sparkles, Users } from "lucide-react";
import { useState } from "react";
import { Card, EmptyState, SkeletonCard } from "@/components/shared";
import { NewGroupModal } from "@/components/split/NewGroupModal";
import { SettleUpPanel } from "@/components/split/SettleUpPanel";
import { SplitExpenseBuilder } from "@/components/split/SplitExpenseBuilder";
import { SplitGroupBanner } from "@/components/split/SplitGroupBanner";
import type { SplitGroupView } from "@/db/repositories/split.repo";
import type { MinimalTransfer } from "@/lib/domain/split-math";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function SplitPage() {
  const queryClient = useQueryClient();
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [settledBanner, setSettledBanner] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{ groups: SplitGroupView[] }>({
    queryKey: ["split-groups"],
    queryFn: async () => {
      const res = await fetch("/api/split");
      if (!res.ok) throw new Error("Failed to load split groups");
      return res.json();
    },
  });

  const groups = data?.groups ?? [];
  const activeGroup = groups.find((g) => g.id === selectedGroupId) ?? groups[0] ?? null;

  const mutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await fetch("/api/split", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          typeof body?.error === "string" ? body.error : "Could not save split update"
        );
      }
      return res.json() as Promise<{ groups: SplitGroupView[] }>;
    },
    onSuccess: (next) => {
      setActionError(null);
      queryClient.setQueryData(["split-groups"], next);
    },
    onError: (err: Error) => {
      setActionError(err.message);
    },
  });

  const handleSettle = (t: MinimalTransfer) => {
    if (!activeGroup) return;
    setSettledBanner(null);
    mutation.mutate(
      {
        action: "settle",
        groupId: activeGroup.id,
        fromMemberId: t.fromMemberId,
        toMemberId: t.toMemberId,
        amountInr: t.amountInr,
      },
      {
        onSuccess: () => {
          setSettledBanner(
            `Recorded settlement: ${t.fromName} paid ${t.toName} ₹${t.amountInr.toFixed(0)}.`
          );
          const prefersReduced =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          if (!prefersReduced) {
            confetti({ particleCount: 55, spread: 55, origin: { y: 0.7 } });
          }
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading Campus Split">
        <SkeletonCard hasHeader hasMetric lines={2} />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SkeletonCard hasHeader lines={4} />
          </div>
          <SkeletonCard hasHeader lines={4} />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="p-8 text-center">
        <AlertCircle
          className="mx-auto h-7 w-7 text-rose-600 dark:text-[#FB7185]"
          aria-hidden="true"
        />
        <h1 className="mt-3 font-display text-xl font-semibold">Could not load Campus Split</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          There was a problem fetching your split groups from local storage.
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try Again
        </button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <SplitGroupBanner
        groups={groups}
        activeGroup={activeGroup}
        onSelectGroup={(id) => {
          setSelectedGroupId(id);
          setActionError(null);
          setSettledBanner(null);
        }}
        onOpenNewGroup={() => setNewGroupOpen(true)}
      />

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-600/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-800 dark:text-[#FB7185]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {settledBanner && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-lg border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-800 dark:text-[#34D399]"
        >
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{settledBanner}</span>
        </div>
      )}

      {groups.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No split groups yet"
          description="Create your first group for canteen outings, PG utilities, or fest committees."
          action={
            <button
              type="button"
              onClick={() => setNewGroupOpen(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Split Group
            </button>
          }
        />
      ) : (
        activeGroup && (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Left 2 cols: Expense Builder + Recent Group Activity */}
            <div className="space-y-6 lg:col-span-2">
              <SplitExpenseBuilder
                group={activeGroup}
                isSubmitting={mutation.isPending}
                onOpenNewGroup={() => setNewGroupOpen(true)}
                onAddExpense={async (payload) => {
                  await mutation.mutateAsync({ action: "add_expense", ...payload });
                }}
              />

              <Card className="p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold tracking-tight">
                      Recent Group Activity
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Chronological expenses logged in {activeGroup.name}
                    </p>
                  </div>
                  <span className="rounded-md bg-[var(--bg-muted)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                    {activeGroup.expenses.length} item{activeGroup.expenses.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="mt-4">
                  {activeGroup.expenses.length === 0 ? (
                    <div className="flex items-center gap-3 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-base)] p-5 text-xs text-[var(--text-secondary)]">
                      <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        No expenses logged yet in {activeGroup.name}. Use the builder above to add
                        the first bill.
                      </span>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)]">
                      {activeGroup.expenses.map((exp) => (
                        <li
                          key={exp.id}
                          className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-[var(--text-primary)]">
                              {exp.title}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                              <span>Paid by {exp.paidByName}</span>
                              <span aria-hidden="true">·</span>
                              <span className="rounded bg-[var(--bg-muted)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                                {exp.splitMode}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{formatShortDate(exp.createdAt)}</span>
                            </div>
                          </div>
                          <div className="shrink-0 font-display text-base font-semibold tabular-nums">
                            ₹{exp.amountInr.toFixed(0)}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Card>
            </div>

            {/* Right col: Minimal-Transfer Settle Up + Individual Balances */}
            <div className="space-y-6">
              <SettleUpPanel
                group={activeGroup}
                isSettling={mutation.isPending}
                onSettle={handleSettle}
              />
            </div>
          </div>
        )
      )}

      <NewGroupModal
        open={newGroupOpen}
        onOpenChange={setNewGroupOpen}
        isSubmitting={mutation.isPending}
        onCreateGroup={async (payload) => {
          const res = await mutation.mutateAsync({ action: "create_group", ...payload });
          if (res.groups[0]) {
            setSelectedGroupId(res.groups[0].id);
          }
        }}
      />
    </div>
  );
}
