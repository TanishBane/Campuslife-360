"use client";

import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/shared";
import type { CoachDashboardData } from "@/db/repositories/coach.repo";
import type { CoachCategory } from "@/lib/domain/budget-nudges";

interface BudgetPlanCardProps {
  profile: CoachDashboardData["profile"];
  breakdown: CoachDashboardData["categoryBreakdown"];
  discretionaryPoolInr: number;
  isSubmitting: boolean;
  onUpdateBudget: (payload: {
    monthlyAllowanceInr: number;
    fixedCostsInr: number;
    savingsGoalInr: number;
  }) => Promise<void>;
  onUpdateCategoryLimit: (category: CoachCategory, monthlyLimitInr: number) => Promise<void>;
}

export function BudgetPlanCard({
  profile,
  breakdown,
  discretionaryPoolInr,
  isSubmitting,
  onUpdateBudget,
  onUpdateCategoryLimit,
}: BudgetPlanCardProps) {
  const [allowanceEdit, setAllowanceEdit] = useState<string | null>(null);
  const [fixedEdit, setFixedEdit] = useState<string | null>(null);
  const [savingsEdit, setSavingsEdit] = useState<string | null>(null);
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [limitEdits, setLimitEdits] = useState<Record<string, string>>({});
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const allowanceVal = Number(allowanceEdit ?? profile.monthlyAllowanceInr);
  const fixedVal = Number(fixedEdit ?? profile.fixedCostsInr);
  const savingsVal = Number(savingsEdit ?? profile.savingsGoalInr);

  const previewPool = Math.max(
    0,
    (Number.isFinite(allowanceVal) ? allowanceVal : 0) -
      (Number.isFinite(fixedVal) ? fixedVal : 0) -
      (Number.isFinite(savingsVal) ? savingsVal : 0)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavedMsg(null);

    if (
      !Number.isFinite(allowanceVal) ||
      allowanceVal < 0 ||
      !Number.isFinite(fixedVal) ||
      fixedVal < 0 ||
      !Number.isFinite(savingsVal) ||
      savingsVal < 0
    ) {
      setErrorMsg("All budget amounts must be ₹0 or higher.");
      return;
    }

    await onUpdateBudget({
      monthlyAllowanceInr: allowanceVal,
      fixedCostsInr: fixedVal,
      savingsGoalInr: savingsVal,
    });
    setAllowanceEdit(null);
    setFixedEdit(null);
    setSavingsEdit(null);
    setSavedMsg("Monthly budget targets updated.");
  };

  return (
    <Card className="p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight">Monthly Budget</h2>
          <p className="text-xs text-[var(--text-secondary)]">Period: {profile.monthKey}</p>
        </div>
        <span className="rounded-md bg-[var(--bg-muted)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--text-primary)]">
          Pool: ₹{(previewPool || discretionaryPoolInr).toLocaleString("en-IN")}
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <div>
          <label
            htmlFor="budget-allowance"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Monthly Allowance (₹)
          </label>
          <input
            id="budget-allowance"
            type="number"
            min="0"
            value={allowanceEdit ?? String(profile.monthlyAllowanceInr)}
            onChange={(e) => {
              setAllowanceEdit(e.target.value);
              setSavedMsg(null);
              setErrorMsg(null);
            }}
            className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="budget-fixed"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Fixed Commitments — PG, Pass, Plans (₹)
          </label>
          <input
            id="budget-fixed"
            type="number"
            min="0"
            value={fixedEdit ?? String(profile.fixedCostsInr)}
            onChange={(e) => {
              setFixedEdit(e.target.value);
              setSavedMsg(null);
              setErrorMsg(null);
            }}
            className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="budget-savings"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            Monthly Savings Allocation (₹)
          </label>
          <input
            id="budget-savings"
            type="number"
            min="0"
            value={savingsEdit ?? String(profile.savingsGoalInr)}
            onChange={(e) => {
              setSavingsEdit(e.target.value);
              setSavedMsg(null);
              setErrorMsg(null);
            }}
            className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm tabular-nums"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-1.5 rounded-lg border border-rose-600/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-800 dark:text-[#FB7185]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {savedMsg && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-1.5 rounded-lg border border-emerald-600/25 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-800 dark:text-[#34D399]"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{savedMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-11 w-full rounded-lg bg-[var(--accent-bg)] text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isSubmitting ? "Updating..." : "Update Budget Targets"}
        </button>
      </form>

      {/* Collapsible Category Caps */}
      <div className="border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          aria-expanded={limitsOpen}
          onClick={() => setLimitsOpen((o) => !o)}
          className="flex min-h-11 w-full items-center justify-between rounded-lg px-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
        >
          <span>Edit Category Caps ({breakdown.length})</span>
          {limitsOpen ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {limitsOpen && (
          <div className="mt-3 space-y-2">
            {breakdown.map((item) => {
              const draft = limitEdits[item.category] ?? String(item.limitInr);
              return (
                <div key={item.category} className="flex items-center gap-2">
                  <label
                    htmlFor={`cap-${item.category}`}
                    className="w-28 shrink-0 text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {item.label}
                  </label>
                  <input
                    id={`cap-${item.category}`}
                    type="number"
                    min="0"
                    value={draft}
                    onChange={(e) =>
                      setLimitEdits((prev) => ({ ...prev, [item.category]: e.target.value }))
                    }
                    className="min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={async () => {
                      const val = Number(draft);
                      if (!Number.isFinite(val) || val < 0) {
                        setErrorMsg("Category cap must be ₹0 or higher.");
                        return;
                      }
                      await onUpdateCategoryLimit(item.category as CoachCategory, val);
                      setSavedMsg(`Updated ${item.label} limit to ₹${val.toFixed(0)}.`);
                    }}
                    className="min-h-10 shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs font-semibold hover:bg-[var(--bg-muted)] disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
