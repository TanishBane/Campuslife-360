"use client";

import { AlertCircle, CheckCircle2, Plus, Receipt, Scale, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Card } from "@/components/shared";
import type { SplitGroupView } from "@/db/repositories/split.repo";

interface SplitExpenseBuilderProps {
  group: SplitGroupView;
  isSubmitting: boolean;
  onAddExpense: (payload: {
    groupId: number;
    title: string;
    paidByMemberId: number;
    amountInr: number;
    splitMode: "equal" | "itemized";
    memberIds?: number[];
    items?: Array<{ memberId: number; itemLabel: string; amountInr: number }>;
  }) => Promise<void>;
  onOpenNewGroup: () => void;
}

export function SplitExpenseBuilder({
  group,
  isSubmitting,
  onAddExpense,
  onOpenNewGroup,
}: SplitExpenseBuilderProps) {
  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [paidBy, setPaidBy] = useState<number>(group.members[0]?.id ?? 0);
  const [splitMode, setSplitMode] = useState<"equal" | "itemized">("equal");
  const [selectedMemberIds, setSelectedMemberIds] = useState<number[]>(() =>
    group.members.map((m) => m.id)
  );
  const [itemAmounts, setItemAmounts] = useState<Record<number, string>>({});
  const [itemLabels, setItemLabels] = useState<Record<number, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setPaidBy(group.members[0]?.id ?? 0);
    setSelectedMemberIds(group.members.map((m) => m.id));
    setItemAmounts({});
    setItemLabels({});
    setFormError(null);
  }, [group.id, group.members]);

  if (group.members.length === 0) {
    return (
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">Add Expense to {group.name}</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              This group has no members yet. Create a new group with at least 2 participants to
              split expenses.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewGroup}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Group with Members
          </button>
        </div>
      </Card>
    );
  }

  const parsedTotal = Number(expAmount);
  const validTotal = Number.isFinite(parsedTotal) && parsedTotal > 0 ? parsedTotal : 0;

  const equalSharePreview =
    selectedMemberIds.length > 0 && validTotal > 0
      ? validTotal / selectedMemberIds.length
      : 0;

  const itemizedSum = group.members.reduce((sum, m) => {
    const val = Number(itemAmounts[m.id] || 0);
    return sum + (Number.isFinite(val) && val >= 0 ? val : 0);
  }, 0);
  const itemizedDiff = Math.round((validTotal - itemizedSum) * 100) / 100;

  const toggleMemberInclusion = (id: number) => {
    setFormError(null);
    setSelectedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const handleAutoSplitRemaining = () => {
    if (validTotal <= 0 || group.members.length === 0) return;
    const totalPaise = Math.round(validTotal * 100);
    const base = Math.floor(totalPaise / group.members.length);
    let rem = totalPaise - base * group.members.length;
    const next: Record<number, string> = {};
    for (const m of group.members) {
      const extra = rem > 0 ? 1 : 0;
      if (rem > 0) rem -= 1;
      next[m.id] = ((base + extra) / 100).toFixed(2);
    }
    setItemAmounts(next);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    const title = expTitle.trim();
    if (!title) {
      setFormError("Please enter an expense title (e.g., Canteen Chai).");
      return;
    }
    if (!Number.isFinite(parsedTotal) || parsedTotal <= 0) {
      setFormError("Enter a valid amount greater than ₹0.");
      return;
    }

    const payerId = paidBy || group.members[0]?.id;
    if (!payerId) {
      setFormError("Select who paid for this expense.");
      return;
    }

    if (splitMode === "equal") {
      if (selectedMemberIds.length === 0) {
        setFormError("Select at least one member to split this expense equally.");
        return;
      }
      await onAddExpense({
        groupId: group.id,
        title,
        paidByMemberId: payerId,
        amountInr: parsedTotal,
        splitMode: "equal",
        memberIds: selectedMemberIds,
      });
    } else {
      if (Math.abs(itemizedDiff) > 0.05) {
        setFormError(
          itemizedDiff > 0
            ? `Itemized shares are ₹${itemizedDiff.toFixed(2)} short of ₹${parsedTotal.toFixed(2)}.`
            : `Itemized shares exceed ₹${parsedTotal.toFixed(2)} by ₹${Math.abs(itemizedDiff).toFixed(2)}.`
        );
        return;
      }
      const items = group.members.map((m) => ({
        memberId: m.id,
        itemLabel: itemLabels[m.id]?.trim() || `${title} share`,
        amountInr: Math.max(0, Number(itemAmounts[m.id] || 0)),
      }));
      await onAddExpense({
        groupId: group.id,
        title,
        paidByMemberId: payerId,
        amountInr: parsedTotal,
        splitMode: "itemized",
        items,
      });
    }

    setExpTitle("");
    setExpAmount("");
    setItemAmounts({});
    setItemLabels({});
    setSuccessMsg(`Added "${title}" (₹${parsedTotal.toFixed(0)}) to ${group.name}.`);
  };

  return (
    <Card className="p-5 sm:p-6">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight">
              Add Expense to {group.name}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Choose equal splitting or assign exact item amounts per member.
            </p>
          </div>

          <div
            className="inline-flex gap-1 rounded-lg bg-[var(--bg-muted)] p-1"
            role="group"
            aria-label="Split mode"
          >
            {(["equal", "itemized"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={splitMode === mode}
                onClick={() => {
                  setSplitMode(mode);
                  setFormError(null);
                }}
                className={`min-h-11 rounded-md px-3.5 text-xs font-semibold capitalize transition-colors ${
                  splitMode === mode
                    ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Primary Inputs */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="split-exp-title"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Expense title
            </label>
            <input
              id="split-exp-title"
              required
              placeholder="e.g., Canteen Chai & Samosa"
              value={expTitle}
              onChange={(e) => {
                setExpTitle(e.target.value);
                setFormError(null);
              }}
              aria-invalid={Boolean(formError && !expTitle.trim())}
              className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="split-exp-amount"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Total amount (₹)
            </label>
            <input
              id="split-exp-amount"
              required
              type="number"
              min="1"
              step="0.01"
              placeholder="360"
              value={expAmount}
              onChange={(e) => {
                setExpAmount(e.target.value);
                setFormError(null);
              }}
              aria-invalid={Boolean(formError && validTotal <= 0)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="split-exp-paidby"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Paid by
            </label>
            <select
              id="split-exp-paidby"
              value={paidBy || group.members[0]?.id}
              onChange={(e) => setPaidBy(Number(e.target.value))}
              className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm"
            >
              {group.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Equal Split Participant Selector */}
        {splitMode === "equal" && (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Split equally among ({selectedMemberIds.length}/{group.members.length})
              </span>
              {validTotal > 0 && selectedMemberIds.length > 0 && (
                <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--accent-soft-fg)]">
                  ₹{equalSharePreview.toFixed(2)} / person
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {group.members.map((m) => {
                const checked = selectedMemberIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => toggleMemberInclusion(m.id)}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      checked
                        ? "border-[var(--accent-bg)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${
                        checked
                          ? "border-[var(--accent-bg)] bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      {checked ? "✓" : ""}
                    </span>
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Itemized Split Builder */}
        {splitMode === "itemized" && (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Itemized shares</span>
                {validTotal > 0 && (
                  <span
                    className={`ml-1 rounded px-2 py-0.5 tabular-nums ${
                      Math.abs(itemizedDiff) <= 0.05
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-[#34D399]"
                        : "bg-amber-500/10 text-amber-800 dark:text-[#FBBF24]"
                    }`}
                  >
                    {Math.abs(itemizedDiff) <= 0.05
                      ? `Matched ₹${parsedTotal.toFixed(0)}`
                      : itemizedDiff > 0
                        ? `₹${itemizedDiff.toFixed(2)} left to assign`
                        : `₹${Math.abs(itemizedDiff).toFixed(2)} over total`}
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={validTotal <= 0}
                onClick={handleAutoSplitRemaining}
                className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-semibold hover:bg-[var(--bg-muted)] disabled:opacity-50"
              >
                Auto-fill equal shares
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {group.members.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 space-y-2"
                >
                  <label
                    htmlFor={`item-amt-${m.id}`}
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    {m.name} (₹)
                  </label>
                  <input
                    id={`item-amt-${m.id}`}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={itemAmounts[m.id] ?? ""}
                    onChange={(e) => {
                      setItemAmounts((prev) => ({ ...prev, [m.id]: e.target.value }));
                      setFormError(null);
                    }}
                    className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 text-sm tabular-nums"
                  />
                  <input
                    type="text"
                    aria-label={`Item note for ${m.name}`}
                    placeholder="Item note (optional)"
                    value={itemLabels[m.id] ?? ""}
                    onChange={(e) =>
                      setItemLabels((prev) => ({ ...prev, [m.id]: e.target.value }))
                    }
                    className="min-h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-rose-600/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-[#FB7185]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-lg border border-emerald-600/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:text-[#34D399]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <Receipt className="h-4 w-4" aria-hidden="true" />
          {isSubmitting ? "Saving expense..." : "Add Split Expense"}
        </button>
      </form>
    </Card>
  );
}
