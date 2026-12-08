"use client";

import { AlertCircle, CheckCircle2, Plus, Target, Trash2 } from "lucide-react";
import { useState } from "react";
import { Card, DemoDataBadge, EmptyState } from "@/components/shared";
import type { SavingsGoalView } from "@/db/repositories/coach.repo";

interface SavingsGoalsCardProps {
  goals: SavingsGoalView[];
  isSubmitting: boolean;
  onCreateGoal: (payload: {
    label: string;
    targetInr: number;
    savedInr?: number;
    targetDate?: string;
  }) => Promise<void>;
  onUpdateGoal: (payload: {
    goalId: number;
    savedInr?: number;
    targetInr?: number;
  }) => Promise<void>;
  onDeleteGoal: (goalId: number) => Promise<void>;
}

export function SavingsGoalsCard({
  goals,
  isSubmitting,
  onCreateGoal,
  onUpdateGoal,
  onDeleteGoal,
}: SavingsGoalsCardProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [label, setLabel] = useState("");
  const [targetInr, setTargetInr] = useState("");
  const [savedInr, setSavedInr] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    const trimmed = label.trim();
    const target = Number(targetInr);
    const saved = savedInr.trim() ? Number(savedInr) : 0;

    if (trimmed.length < 2) {
      setError("Goal label must be at least 2 characters.");
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setError("Target amount must be greater than ₹0.");
      return;
    }
    if (!Number.isFinite(saved) || saved < 0) {
      setError("Saved amount cannot be negative.");
      return;
    }

    await onCreateGoal({
      label: trimmed,
      targetInr: target,
      savedInr: saved,
      targetDate: targetDate.trim() || undefined,
    });
    setLabel("");
    setTargetInr("");
    setSavedInr("");
    setTargetDate("");
    setShowAdd(false);
    setStatusMsg(`Created savings goal "${trimmed}".`);
  };

  return (
    <Card className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight">Savings Goals</h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Track dedicated campus targets alongside your monthly savings allocation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAdd((prev) => !prev);
            setError(null);
          }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3.5 text-xs font-semibold hover:bg-[var(--bg-muted)]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {showAdd ? "Cancel" : "Add Goal"}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreate}
          noValidate
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-4 space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="goal-label"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Goal name
              </label>
              <input
                id="goal-label"
                required
                placeholder="e.g., Semester Exam Prep & Laptop Fund"
                value={label}
                onChange={(e) => {
                  setLabel(e.target.value);
                  setError(null);
                }}
                className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="goal-target"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Target amount (₹)
              </label>
              <input
                id="goal-target"
                required
                type="number"
                min="1"
                placeholder="5000"
                value={targetInr}
                onChange={(e) => {
                  setTargetInr(e.target.value);
                  setError(null);
                }}
                className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="goal-saved"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Already saved (₹, optional)
              </label>
              <input
                id="goal-saved"
                type="number"
                min="0"
                placeholder="0"
                value={savedInr}
                onChange={(e) => {
                  setSavedInr(e.target.value);
                  setError(null);
                }}
                className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm tabular-nums"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="goal-date"
                className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Target date (optional)
              </label>
              <input
                id="goal-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-600/25 bg-rose-500/10 px-3 py-2 text-xs text-rose-800 dark:text-[#FB7185]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-11 w-full rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isSubmitting ? "Saving goal..." : "Create Savings Goal"}
          </button>
        </form>
      )}

      {statusMsg && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-lg border border-emerald-600/25 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-800 dark:text-[#34D399]"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}

      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No savings goals yet"
          description="Set a concrete target (books, emergency buffer, fest trip) and log progress in ₹500 steps."
          className="border-dashed bg-[var(--bg-base)] py-6"
        />
      ) : (
        <ul className="space-y-3">
          {goals.map((g) => {
            const reached = g.savedInr >= g.targetInr;
            return (
              <li
                key={g.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {g.label}
                      </span>
                      {g.isDemo && <DemoDataBadge />}
                    </div>
                    <div className="mt-0.5 text-xs tabular-nums text-[var(--text-secondary)]">
                      ₹{g.savedInr.toLocaleString("en-IN")} of ₹{g.targetInr.toLocaleString("en-IN")}
                      {g.targetDate ? ` · Target ${g.targetDate}` : ""}
                    </div>
                  </div>
                  <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--accent-soft-fg)]">
                    {g.progressPct}%
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label={`${g.label} progress`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={g.progressPct}
                  className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]"
                >
                  <div
                    className={`h-full rounded-full transition-all ${
                      reached ? "bg-emerald-500" : "bg-[var(--accent-bg)]"
                    }`}
                    style={{ width: `${Math.min(100, g.progressPct)}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={async () => {
                        await onUpdateGoal({ goalId: g.id, savedInr: g.savedInr + 250 });
                        setStatusMsg(`Added ₹250 toward "${g.label}".`);
                      }}
                      className="min-h-10 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs font-semibold tabular-nums hover:bg-[var(--bg-muted)] disabled:opacity-50"
                    >
                      +₹250
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={async () => {
                        await onUpdateGoal({ goalId: g.id, savedInr: g.savedInr + 500 });
                        setStatusMsg(`Added ₹500 toward "${g.label}".`);
                      }}
                      className="min-h-10 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs font-semibold tabular-nums hover:bg-[var(--bg-muted)] disabled:opacity-50"
                    >
                      +₹500
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isSubmitting}
                    aria-label={`Delete savings goal ${g.label}`}
                    onClick={async () => {
                      await onDeleteGoal(g.id);
                      setStatusMsg(`Removed goal "${g.label}".`);
                    }}
                    className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-rose-600 dark:hover:text-[#FB7185] disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
