"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileSpreadsheet, MessageSquareText, Plus, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { useState } from "react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DemoDataBadge } from "@/components/shared/Badges";
import type { CoachDashboardData } from "@/db/repositories/coach.repo";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/domain/budget-nudges";

const SAMPLE_SMS =
  "Rs. 165.00 debited from A/c XX4821 on 08-12-26 to Anand Stall Vada Pav via UPI Ref 789012. Avl Bal Rs. 6,410.00";

export default function CoachPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"manual" | "sms" | "csv">("manual");
  const [merchant, setMerchant] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("auto");
  const [smsText, setSmsText] = useState("");
  const [csvText, setCsvText] = useState("NM Canteen, 75, canteen\nBEST Bus, 25, commute");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [allowanceEdit, setAllowanceEdit] = useState<string | null>(null);
  const [fixedEdit, setFixedEdit] = useState<string | null>(null);
  const [savingsEdit, setSavingsEdit] = useState<string | null>(null);

  const { data, isLoading } = useQuery<CoachDashboardData>({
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
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action failed");
      return json as CoachDashboardData;
    },
    onSuccess: (next) => {
      setErrorMsg(null);
      queryClient.setQueryData(["coach-dashboard"], next);
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  if (isLoading || !data) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[var(--bg-card)]" />;
  }

  return (
    <div className="space-y-6">
      {/* Safe-to-Spend Hero */}
      <section className="glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DemoDataBadge />
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                Manual / CSV / Redacted SMS only — no automatic bank access
              </span>
            </div>
            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Smart UPI Coach
            </h1>
          </div>

          <div className="rounded-2xl bg-[var(--accent-soft)] px-5 py-3 text-right">
            <div className="text-xs font-medium text-[var(--accent-soft-fg)]">
              Safe-to-Spend Today ({data.summary.remainingDays}d left)
            </div>
            <div className="font-display text-3xl font-bold tabular-nums text-[var(--accent-soft-fg)]">
              ₹{data.summary.safeToSpendTodayInr.toLocaleString("en-IN")}
            </div>
          </div>
        </div>

        {/* Nudges */}
        <div className="mt-5 space-y-2">
          {data.summary.nudges.map((n) => (
            <div
              key={n.id}
              className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-xs font-medium ${
                n.tone === "warn"
                  ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-[#fb7185]"
                  : n.tone === "info"
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-[#fbbf24]"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-[#34d399]"
              }`}
            >
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{n.message}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Expense Entry (Manual / SMS / CSV) */}
        <section className="glass-card rounded-3xl p-6 space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Log Expense</h2>
            <div className="flex gap-1 rounded-xl bg-[var(--bg-muted)] p-1">
              {(
                [
                  ["manual", "Manual", Plus],
                  ["sms", "Paste SMS", MessageSquareText],
                  ["csv", "CSV Import", FileSpreadsheet],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold ${
                    tab === id
                      ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {tab === "manual" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = Number(amount);
                if (!merchant.trim() || !Number.isFinite(amt) || amt <= 0) return;
                mutation.mutate({
                  action: "add_manual",
                  merchant,
                  amountInr: amt,
                  category,
                });
                setMerchant("");
                setAmount("");
              }}
              className="grid gap-3 sm:grid-cols-4"
            >
              <input
                required
                placeholder="Merchant (e.g., NM Canteen)"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className="min-h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm sm:col-span-2"
              />
              <input
                required
                type="number"
                min="1"
                step="0.01"
                placeholder="Amount (₹)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="min-h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm tabular-nums"
              />
              <select
                aria-label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm"
              >
                <option value="auto">Auto-categorize</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={mutation.isPending}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] sm:col-span-4"
              >
                <Wallet className="h-4 w-4" aria-hidden="true" />
                Save Expense
              </button>
            </form>
          )}

          {tab === "sms" && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--text-secondary)]">
                Account numbers and balances are redacted before saving; only parsed fields are
                kept.
              </p>
              <textarea
                rows={3}
                aria-label="Bank or UPI SMS text"
                placeholder="Paste bank/UPI SMS alert here..."
                value={smsText}
                onChange={(e) => setSmsText(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-xs"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSmsText(SAMPLE_SMS)}
                  className="min-h-10 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-medium hover:bg-[var(--bg-muted)]"
                >
                  Use Sample SMS
                </button>
                <button
                  type="button"
                  disabled={mutation.isPending || !smsText.trim()}
                  onClick={() => {
                    mutation.mutate({ action: "parse_sms", smsText });
                    setSmsText("");
                  }}
                  className="min-h-10 rounded-xl bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
                >
                  Parse &amp; Redact SMS
                </button>
              </div>
            </div>
          )}

          {tab === "csv" && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--text-secondary)]">
                Format: <code>merchant, amount_inr, optional_category</code> (one per line).
              </p>
              <textarea
                rows={3}
                aria-label="CSV expense rows"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 font-mono text-xs"
              />
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ action: "import_csv", csvText })}
                className="min-h-10 rounded-xl bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
              >
                Import CSV Rows
              </button>
            </div>
          )}

          {errorMsg && <p className="text-xs font-medium text-rose-500">{errorMsg}</p>}
        </section>

        {/* Budget Setup */}
        <section className="glass-card rounded-3xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold">Monthly Plan</h2>
          <label className="block text-xs text-[var(--text-secondary)]">
            Monthly Allowance (₹)
            <input
              type="number"
              value={allowanceEdit ?? String(data.profile.monthlyAllowanceInr)}
              onChange={(e) => setAllowanceEdit(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm tabular-nums"
            />
          </label>
          <label className="block text-xs text-[var(--text-secondary)]">
            Fixed Costs (₹)
            <input
              type="number"
              value={fixedEdit ?? String(data.profile.fixedCostsInr)}
              onChange={(e) => setFixedEdit(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm tabular-nums"
            />
          </label>
          <label className="block text-xs text-[var(--text-secondary)]">
            Savings Goal (₹)
            <input
              type="number"
              value={savingsEdit ?? String(data.profile.savingsGoalInr)}
              onChange={(e) => setSavingsEdit(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm tabular-nums"
            />
          </label>
          <button
            type="button"
            onClick={() =>
              mutation.mutate({
                action: "update_budget",
                monthlyAllowanceInr: Number(allowanceEdit ?? data.profile.monthlyAllowanceInr),
                fixedCostsInr: Number(fixedEdit ?? data.profile.fixedCostsInr),
                savingsGoalInr: Number(savingsEdit ?? data.profile.savingsGoalInr),
              })
            }
            className="min-h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-semibold hover:bg-[var(--bg-muted)]"
          >
            Update Budget Targets
          </button>
        </section>
      </div>

      {/* Category Spend Chart + Recent Expenses with Rule Correction */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass-card min-w-0 rounded-3xl p-6">
          <h2 className="font-display text-lg font-bold">Spend vs. Category Limits</h2>
          <div className="mt-4 h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryBreakdown}>
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="spentInr" name="Spent (₹)" fill="#b8f227" radius={[6, 6, 0, 0]} />
                <Bar dataKey="limitInr" name="Limit (₹)" fill="#64748b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="glass-card min-w-0 rounded-3xl p-6">
          <h2 className="font-display text-lg font-bold">Recent Expenses</h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Correct any category below to teach CampusLife 360 a rule for that merchant.
          </p>
          <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
            {data.expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{exp.merchant}</div>
                  <div className="truncate text-[11px] text-[var(--text-secondary)]">
                    {exp.redactedSummary || exp.source}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Category for ${exp.merchant}`}
                    value={exp.category}
                    onChange={(e) =>
                      mutation.mutate({
                        action: "correct_category",
                        expenseId: exp.id,
                        category: e.target.value as ExpenseCategory,
                      })
                    }
                    className="min-h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2 text-xs"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <span className="w-16 text-right font-display text-sm font-bold tabular-nums">
                    ₹{exp.amountInr.toFixed(0)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
