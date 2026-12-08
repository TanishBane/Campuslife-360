"use client";

import { Plus, Users } from "lucide-react";
import { Card, DemoDataBadge, SectionHeader } from "@/components/shared";
import type { SplitGroupView } from "@/db/repositories/split.repo";

interface SplitGroupBannerProps {
  groups: SplitGroupView[];
  activeGroup: SplitGroupView | null;
  onSelectGroup: (id: number) => void;
  onOpenNewGroup: () => void;
}

const KIND_LABELS: Record<SplitGroupView["kind"], string> = {
  outing: "Outing",
  pg: "PG / Flat",
  fest: "Fest",
};

export function SplitGroupBanner({
  groups,
  activeGroup,
  onSelectGroup,
  onOpenNewGroup,
}: SplitGroupBannerProps) {
  const totalSpend = activeGroup
    ? activeGroup.expenses.reduce((sum, e) => sum + e.amountInr, 0)
    : 0;
  const pendingCount = activeGroup?.transfers.length ?? 0;
  const pendingVolume = activeGroup
    ? activeGroup.transfers.reduce((sum, t) => sum + t.amountInr, 0)
    : 0;

  const currentUserBalance = activeGroup?.balances.find((b) =>
    activeGroup.members.some((m) => m.id === b.memberId && m.isCurrentUser)
  );

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      <SectionHeader
        as="h1"
        eyebrow="Shared Expenses"
        title="Campus Split"
        description="Split canteen bills, PG utilities, and committee costs equally or item-by-item, with minimal-transfer settlement."
        badge={activeGroup?.isDemo ? <DemoDataBadge /> : undefined}
        action={
          <button
            type="button"
            onClick={onOpenNewGroup}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Group
          </button>
        }
      />

      {/* Group Switcher */}
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Select split group"
      >
        {groups.map((g) => {
          const selected = activeGroup?.id === g.id;
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelectGroup(g.id)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                selected
                  ? "border-[var(--accent-bg)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{g.name}</span>
              <span className="rounded bg-[var(--bg-muted)] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--text-secondary)]">
                {KIND_LABELS[g.kind]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Group Summary Strip */}
      {activeGroup && (
        <div className="grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-4">
          <div>
            <div className="text-xs text-[var(--text-secondary)]">Total group spend</div>
            <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              ₹{totalSpend.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </div>
          </div>

          <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-4">
            <div className="text-xs text-[var(--text-secondary)]">Pending transfers</div>
            <div className="mt-1 flex items-baseline gap-1.5 font-display text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              <span>{pendingCount}</span>
              {pendingVolume > 0 && (
                <span className="font-sans text-xs font-medium text-[var(--text-secondary)]">
                  (₹{pendingVolume.toLocaleString("en-IN", { maximumFractionDigits: 0 })})
                </span>
              )}
            </div>
          </div>

          <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-4">
            <div className="text-xs text-[var(--text-secondary)]">Settled transactions</div>
            <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
              {activeGroup.settledCount}
            </div>
          </div>

          <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-4">
            <div className="text-xs text-[var(--text-secondary)]">Your net position</div>
            <div className="mt-1 font-display text-2xl font-semibold tabular-nums">
              {currentUserBalance ? (
                <span
                  className={
                    currentUserBalance.netInr > 0.01
                      ? "text-emerald-700 dark:text-[#34D399]"
                      : currentUserBalance.netInr < -0.01
                        ? "text-rose-700 dark:text-[#FB7185]"
                        : "text-[var(--text-primary)]"
                  }
                >
                  {currentUserBalance.netInr > 0.01
                    ? `+₹${currentUserBalance.netInr.toFixed(0)}`
                    : currentUserBalance.netInr < -0.01
                      ? `-₹${Math.abs(currentUserBalance.netInr).toFixed(0)}`
                      : "₹0"}
                </span>
              ) : (
                <span className="font-sans text-sm font-medium text-[var(--text-secondary)]">
                  No members
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
