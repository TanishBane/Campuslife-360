"use client";

import { CheckCircle2, Receipt, Search, Sparkles } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/shared";
import type { CoachDashboardData } from "@/db/repositories/coach.repo";
import {
  COACH_CATEGORIES,
  COACH_CATEGORY_LABELS,
  type CoachCategory,
} from "@/lib/domain/budget-nudges";

interface RecentExpensesListProps {
  expenses: CoachDashboardData["expenses"];
  rules: CoachDashboardData["rules"];
  isPending: boolean;
  onCorrectCategory: (expenseId: number, category: CoachCategory, merchant: string) => Promise<void>;
}

const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual",
  sms: "Redacted SMS",
  csv: "CSV",
  demo: "Demo sample",
};

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function RecentExpensesList({
  expenses,
  rules,
  isPending,
  onCorrectCategory,
}: RecentExpensesListProps) {
  const [filterCat, setFilterCat] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [learnedNotice, setLearnedNotice] = useState<string | null>(null);

  const learnedRulesCount = rules.filter((r) => r.createdFromCorrection).length;
  const query = search.trim().toLowerCase();
  const visibleExpenses = expenses.filter((e) => {
    const matchesCat = filterCat === "all" || e.category === filterCat;
    const matchesSearch =
      !query ||
      e.merchant.toLowerCase().includes(query) ||
      e.redactedSummary.toLowerCase().includes(query);
    return matchesCat && matchesSearch;
  });

  const handleCategoryChange = async (
    expenseId: number,
    merchant: string,
    nextCategory: CoachCategory
  ) => {
    await onCorrectCategory(expenseId, nextCategory, merchant);
    setLearnedNotice(
      `Rule learned: future "${merchant}" entries will auto-tag as ${COACH_CATEGORY_LABELS[nextCategory]}.`
    );
  };

  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight">
            Transaction History
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Correct any category below to teach Smart UPI Coach a deterministic merchant rule.
          </p>
        </div>

        {learnedRulesCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[var(--accent-soft-fg)]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {learnedRulesCount} learned rule{learnedRulesCount === 1 ? "" : "s"}
          </span>
        )}
      </div>

      {/* Filter Row */}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search transactions"
            placeholder="Search merchant or note..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] pr-3 pl-9 text-xs"
          />
        </div>

        <select
          aria-label="Filter expenses by category"
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs font-medium"
        >
          <option value="all">All categories ({expenses.length})</option>
          {COACH_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {COACH_CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      {learnedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-600/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:text-[#34D399]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{learnedNotice}</span>
        </div>
      )}

      <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
        {visibleExpenses.length === 0 ? (
          <div className="flex items-center gap-3 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-base)] p-5 text-xs text-[var(--text-secondary)]">
            <Receipt className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              {expenses.length === 0
                ? "No expenses logged yet. Add a manual expense, paste a redacted SMS, or import CSV rows."
                : "No transactions match your current filter."}
            </span>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)]">
            {visibleExpenses.map((exp) => (
              <li
                key={exp.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:flex-nowrap"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold text-[var(--text-primary)]">
                      {exp.merchant}
                    </span>
                    <span className="shrink-0 rounded bg-[var(--bg-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                      {SOURCE_LABELS[exp.source] ?? exp.source}
                    </span>
                    {exp.occurredAt && (
                      <span className="text-[10px] text-[var(--text-tertiary)]">
                        {formatTime(exp.occurredAt)}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                    {exp.redactedSummary || "Manual entry"}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <select
                    aria-label={`Category for ${exp.merchant}`}
                    disabled={isPending}
                    value={exp.category}
                    onChange={(e) =>
                      handleCategoryChange(
                        exp.id,
                        exp.merchant,
                        e.target.value as CoachCategory
                      )
                    }
                    className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs font-medium"
                  >
                    {COACH_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {COACH_CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                  <span className="w-16 text-right font-display text-sm font-semibold tabular-nums">
                    ₹{exp.amountInr.toFixed(0)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
