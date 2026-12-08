"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { BudgetPlanCard } from "@/components/coach/BudgetPlanCard";
import { ExpenseEntryForm, QuickAddDrawer } from "@/components/coach/ExpenseEntryPanel";
import { RecentExpensesList } from "@/components/coach/RecentExpensesList";
import { SavingsGoalsCard } from "@/components/coach/SavingsGoalsCard";
import { SpendBreakdownChart } from "@/components/coach/SpendBreakdownChart";
import {
  Card,
  DemoDataBadge,
  SectionHeader,
  SkeletonCard,
  StatusPill,
} from "@/components/shared";
import type { CoachDashboardData } from "@/db/repositories/coach.repo";
import type { CoachCategory } from "@/lib/domain/budget-nudges";

export default function CoachPage() {
  const queryClient = useQueryClient();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<CoachDashboardData>({
    queryKey: ["coach-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/coach");
      if (!res.ok) throw new Error("Failed to load UPI coach");
      return res.json();
    },
  });

  const mutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof json?.error === "string" ? json.error : "Could not save update");
      }
      return json as CoachDashboardData;
    },
    onSuccess: (next) => {
      setErrorMsg(null);
      queryClient.setQueryData(["coach-dashboard"], next);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading Smart UPI Coach">
        <SkeletonCard hasHeader hasMetric lines={2} />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SkeletonCard hasHeader lines={4} />
          </div>
          <SkeletonCard hasHeader lines={4} />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <SkeletonCard hasHeader lines={4} />
          <SkeletonCard hasHeader lines={4} />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="p-8 text-center">
        <AlertCircle
          className="mx-auto h-7 w-7 text-rose-600 dark:text-[#FB7185]"
          aria-hidden="true"
        />
        <h1 className="mt-3 font-display text-xl font-semibold">Could not load Smart UPI Coach</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          There was an issue fetching your local spending plan and entries.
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

  const runMutation = async (payload: Record<string, unknown>) => {
    await mutation.mutateAsync(payload);
  };

  return (
    <div className="space-y-6">
      {/* Safe-to-Spend Command Card */}
      <Card className="p-5 sm:p-6 space-y-5">
        <SectionHeader
          as="h1"
          eyebrow="Personal Finance"
          title="Smart UPI Coach"
          description="Daily Safe-to-Spend calculated from your monthly allowance, fixed commitments, and savings goal."
          badge={
            <div className="flex flex-wrap items-center gap-2">
              <DemoDataBadge />
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Manual / CSV / Redacted SMS only — no automatic bank access
              </span>
            </div>
          }
          action={
            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Quick Add
            </button>
          }
        />

        {/* Editorial Fintech Split: Primary Safe-to-Spend + Breakdown Metrics */}
        <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-5 lg:grid-cols-12">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-4 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Safe-to-Spend Today ({data.summary.remainingDays}d left in {data.profile.monthKey})
              </span>
              <StatusPill
                status={
                  data.summary.safeToSpendTodayInr > 150
                    ? "safe"
                    : data.summary.safeToSpendTodayInr > 0
                      ? "watch"
                      : "danger"
                }
                label={
                  data.summary.safeToSpendTodayInr > 150
                    ? "On pace"
                    : data.summary.safeToSpendTodayInr > 0
                      ? "Tight"
                      : "Depleted"
                }
              />
            </div>
            <div className="mt-2 font-display text-3xl font-bold tabular-nums text-[var(--text-primary)] sm:text-4xl">
              ₹{data.summary.safeToSpendTodayInr.toLocaleString("en-IN")}
              <span className="ml-1 font-sans text-sm font-normal text-[var(--text-secondary)]">
                / day
              </span>
            </div>
            <p className="mt-2 text-xs tabular-nums text-[var(--text-secondary)]">
              ₹{data.summary.remainingMonthInr.toLocaleString("en-IN")} remaining pool ÷{" "}
              {data.summary.remainingDays} days
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3.5">
              <div className="text-xs text-[var(--text-secondary)]">Allowance</div>
              <div className="mt-1 font-display text-xl font-semibold tabular-nums">
                ₹{data.profile.monthlyAllowanceInr.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3.5">
              <div className="text-xs text-[var(--text-secondary)]">Fixed costs</div>
              <div className="mt-1 font-display text-xl font-semibold tabular-nums">
                ₹{data.profile.fixedCostsInr.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3.5">
              <div className="text-xs text-[var(--text-secondary)]">Spent this month</div>
              <div className="mt-1 font-display text-xl font-semibold tabular-nums">
                ₹{data.summary.spentTotalInr.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3.5">
              <div className="text-xs text-[var(--text-secondary)]">Savings target</div>
              <div className="mt-1 font-display text-xl font-semibold tabular-nums text-emerald-700 dark:text-[#34D399]">
                ₹{data.profile.savingsGoalInr.toLocaleString("en-IN")}
              </div>
            </div>
          </div>
        </div>

        {/* Actionable Insights & Nudges */}
        <div className="grid gap-3 md:grid-cols-2">
          {data.insights.map((ins) => (
            <div
              key={ins.id}
              className="flex items-start gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3.5 text-xs"
            >
              <StatusPill
                status={
                  ins.tone === "warn" ? "watch" : ins.tone === "positive" ? "safe" : "info"
                }
                label={
                  ins.tone === "warn" ? "Watch" : ins.tone === "positive" ? "Pace" : "Insight"
                }
              />
              <div className="min-w-0">
                <div className="font-semibold text-[var(--text-primary)]">{ins.title}</div>
                <p className="mt-0.5 leading-relaxed text-[var(--text-secondary)]">{ins.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {data.summary.nudges.length > 0 && (
          <div className="space-y-2">
            {data.summary.nudges.map((n) => {
              const Icon =
                n.tone === "warn"
                  ? ShieldAlert
                  : n.tone === "info"
                    ? AlertTriangle
                    : n.tone === "positive"
                      ? CheckCircle2
                      : Sparkles;
              const label =
                n.tone === "warn" ? "Over limit" : n.tone === "info" ? "Watch" : "On track";

              return (
                <div
                  key={n.id}
                  className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs font-medium ${
                    n.tone === "warn"
                      ? "border-rose-600/25 bg-rose-500/10 text-rose-800 dark:text-[#FB7185]"
                      : n.tone === "info"
                        ? "border-amber-600/25 bg-amber-500/10 text-amber-800 dark:text-[#FBBF24]"
                        : "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-[#34D399]"
                  }`}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    <strong className="mr-1.5 font-semibold">{label}:</strong>
                    {n.message}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-600/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-800 dark:text-[#FB7185]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Expense Entry + Monthly Budget */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold tracking-tight">Log Expense</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Add manually, paste a bank/UPI SMS with automatic redaction, or import CSV rows.
            </p>
          </div>
          <ExpenseEntryForm isSubmitting={mutation.isPending} onMutate={runMutation} />
        </Card>

        <BudgetPlanCard
          profile={data.profile}
          breakdown={data.categoryBreakdown}
          discretionaryPoolInr={data.summary.discretionaryPoolInr}
          isSubmitting={mutation.isPending}
          onUpdateBudget={async (payload) => {
            await runMutation({ action: "update_budget", ...payload });
          }}
          onUpdateCategoryLimit={async (category, monthlyLimitInr) => {
            await runMutation({
              action: "update_category_limit",
              category,
              monthlyLimitInr,
            });
          }}
        />
      </div>

      {/* Spending Chart + Savings Goals */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SpendBreakdownChart breakdown={data.categoryBreakdown} />
        </div>

        <SavingsGoalsCard
          goals={data.savingsGoals}
          isSubmitting={mutation.isPending}
          onCreateGoal={async (payload) => {
            await runMutation({ action: "create_goal", ...payload });
          }}
          onUpdateGoal={async (payload) => {
            await runMutation({ action: "update_goal", ...payload });
          }}
          onDeleteGoal={async (goalId) => {
            await runMutation({ action: "delete_goal", goalId });
          }}
        />
      </div>

      {/* Full Transaction History */}
      <RecentExpensesList
        expenses={data.expenses}
        rules={data.rules}
        isPending={mutation.isPending}
        onCorrectCategory={async (expenseId, category: CoachCategory) => {
          await runMutation({
            action: "correct_category",
            expenseId,
            category,
          });
        }}
      />

      <QuickAddDrawer
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        isSubmitting={mutation.isPending}
        onMutate={runMutation}
      />
    </div>
  );
}
