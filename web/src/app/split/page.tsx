"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  Copy,
  Plus,
  QrCode,
  Receipt,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { DemoDataBadge } from "@/components/shared/Badges";
import type { SplitGroupView } from "@/db/repositories/split.repo";
import type { MinimalTransfer } from "@/lib/domain/split-math";
import { buildPoliteWhatsAppReminder, buildUpiDeepLink } from "@/lib/domain/upi-link";

export default function SplitPage() {
  const queryClient = useQueryClient();
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [qrTransfer, setQrTransfer] = useState<MinimalTransfer | null>(null);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  // New group modal
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupKind, setGroupKind] = useState<"outing" | "pg" | "fest">("outing");
  const [membersText, setMembersText] = useState("Aarav (You):aarav.demo@okaxis, Riya:riya.demo@okicici, Kabir:kabir.demo@oksbi");

  // Add expense form
  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [paidBy, setPaidBy] = useState<number>(0);
  const [splitMode, setSplitMode] = useState<"equal" | "itemized">("equal");
  const [itemAmounts, setItemAmounts] = useState<Record<number, string>>({});

  const { data, isLoading } = useQuery<{ groups: SplitGroupView[] }>({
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
      if (!res.ok) throw new Error("Split action failed");
      return res.json() as Promise<{ groups: SplitGroupView[] }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["split-groups"] });
    },
  });

  const handleSettle = (t: MinimalTransfer) => {
    if (!activeGroup) return;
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
          setQrTransfer(null);
          const prefersReduced =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          if (!prefersReduced) {
            confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
          }
        },
      }
    );
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const payerId = paidBy || activeGroup.members[0]?.id;
    const amt = Number(expAmount);
    if (!expTitle.trim() || !payerId || !Number.isFinite(amt) || amt <= 0) return;

    if (splitMode === "equal") {
      mutation.mutate({
        action: "add_expense",
        groupId: activeGroup.id,
        title: expTitle,
        paidByMemberId: payerId,
        amountInr: amt,
        splitMode: "equal",
      });
    } else {
      const items = activeGroup.members.map((m) => ({
        memberId: m.id,
        itemLabel: `${expTitle} share`,
        amountInr: Number(itemAmounts[m.id] || 0),
      }));
      mutation.mutate({
        action: "add_expense",
        groupId: activeGroup.id,
        title: expTitle,
        paidByMemberId: payerId,
        amountInr: amt,
        splitMode: "itemized",
        items,
      });
    }
    setExpTitle("");
    setExpAmount("");
    setItemAmounts({});
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMembers = membersText
      .split(",")
      .map((chunk, idx) => {
        const [name, upiId] = chunk.split(":").map((s) => s.trim());
        return { name: name || `Member ${idx + 1}`, upiId: upiId || "", isCurrentUser: idx === 0 };
      })
      .filter((m) => m.name);
    if (!groupName.trim() || parsedMembers.length < 2) return;

    mutation.mutate(
      {
        action: "create_group",
        name: groupName,
        kind: groupKind,
        members: parsedMembers,
      },
      {
        onSuccess: () => {
          setNewGroupOpen(false);
          setGroupName("");
        },
      }
    );
  };

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-3xl bg-[var(--bg-card)]" />;
  }

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <DemoDataBadge />
            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Campus Split
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Equal &amp; itemized splits for canteen outings, PG bills, and fest committees with
              minimal-transfer settle-up and UPI links (where supported).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewGroupOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Group
          </button>
        </div>

        {/* Group Pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGroupId(g.id)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                activeGroup?.id === g.id
                  ? "border-[var(--accent-bg)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {g.name}
              <span className="rounded-md bg-[var(--bg-muted)] px-1.5 py-0.5 text-[10px] uppercase">
                {g.kind}
              </span>
            </button>
          ))}
        </div>
      </section>

      {activeGroup && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Add Expense + History */}
          <div className="space-y-6 lg:col-span-2">
            <form onSubmit={handleAddExpense} className="glass-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold">
                  Add Expense to {activeGroup.name}
                </h2>
                <div className="flex gap-1 rounded-xl bg-[var(--bg-muted)] p-1">
                  {(["equal", "itemized"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSplitMode(m)}
                      className={`min-h-8 rounded-lg px-3 text-xs font-semibold capitalize ${
                        splitMode === m
                          ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="Title (e.g., Canteen Chai)"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="min-h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm"
                />
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="Amount (₹)"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className="min-h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm tabular-nums"
                />
                <select
                  aria-label="Paid by"
                  value={paidBy || activeGroup.members[0]?.id}
                  onChange={(e) => setPaidBy(Number(e.target.value))}
                  className="min-h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-sm"
                >
                  {activeGroup.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      Paid by {m.name}
                    </option>
                  ))}
                </select>
              </div>

              {splitMode === "itemized" && (
                <div className="grid gap-2 sm:grid-cols-3">
                  {activeGroup.members.map((m) => (
                    <label
                      key={m.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 text-xs"
                    >
                      <span className="block font-medium">{m.name} share (₹)</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={itemAmounts[m.id] ?? ""}
                        onChange={(e) =>
                          setItemAmounts((prev) => ({ ...prev, [m.id]: e.target.value }))
                        }
                        className="mt-1 min-h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2 tabular-nums"
                      />
                    </label>
                  ))}
                </div>
              )}

              <button
                type="submit"
                disabled={mutation.isPending}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-bg)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)]"
              >
                <Receipt className="h-4 w-4" aria-hidden="true" />
                Add Split Expense
              </button>
            </form>

            {/* Expenses Ledger */}
            <section className="glass-card rounded-3xl p-6">
              <h2 className="font-display text-lg font-bold">Group Ledger</h2>
              <div className="mt-4 space-y-2.5">
                {activeGroup.expenses.length === 0 ? (
                  <p className="text-sm text-[var(--text-secondary)]">No expenses logged yet.</p>
                ) : (
                  activeGroup.expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3 text-sm"
                    >
                      <div>
                        <div className="font-semibold">{exp.title}</div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          Paid by {exp.paidByName} • {exp.splitMode} split
                        </div>
                      </div>
                      <div className="font-display text-base font-bold tabular-nums">
                        ₹{exp.amountInr.toFixed(0)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Minimal-Transfers Settle Up */}
          <div className="space-y-6">
            <section className="glass-card rounded-3xl p-6">
              <h2 className="font-display text-lg font-bold">Minimal-Transfer Settle Up</h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                UPI links &amp; QR work where supported by installed UPI apps.
              </p>

              <div className="mt-4 space-y-3">
                {activeGroup.transfers.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-700 dark:text-[#34d399]">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    All settled up! Zero pending transfers.
                  </div>
                ) : (
                  activeGroup.transfers.map((t, i) => {
                    const reminder = buildPoliteWhatsAppReminder({
                      fromName: t.fromName,
                      toName: t.toName,
                      amountInr: t.amountInr,
                      groupName: activeGroup.name,
                      upiId: t.toUpiId,
                    });
                    return (
                      <div
                        key={`${t.fromMemberId}-${t.toMemberId}-${i}`}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-semibold">
                            {t.fromName} &rarr; {t.toName}
                          </div>
                          <div className="font-display text-lg font-bold tabular-nums text-[var(--accent-bg)]">
                            ₹{t.amountInr.toFixed(0)}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setQrTransfer(t)}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[var(--accent-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)]"
                          >
                            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                            UPI Pay / QR
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(reminder);
                              setCopiedMsg(`Copied polite WhatsApp reminder for ${t.fromName}`);
                            }}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-muted)]"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            WhatsApp Reminder
                          </button>
                          <button
                            type="button"
                            disabled={mutation.isPending}
                            onClick={() => handleSettle(t)}
                            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-[#34d399]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Mark Settled
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
                {copiedMsg && (
                  <p className="text-xs font-medium text-emerald-600 dark:text-[#34d399]">
                    {copiedMsg}
                  </p>
                )}
              </div>

              {/* Net Balances */}
              <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  Net Member Balances
                </div>
                <div className="mt-2 space-y-1.5">
                  {activeGroup.balances.map((b) => (
                    <div key={b.memberId} className="flex justify-between text-xs tabular-nums">
                      <span>{b.name}</span>
                      <span
                        className={
                          b.netInr >= 0
                            ? "font-semibold text-emerald-600 dark:text-[#34d399]"
                            : "font-semibold text-rose-600 dark:text-[#fb7185]"
                        }
                      >
                        {b.netInr >= 0 ? `+₹${b.netInr.toFixed(0)}` : `-₹${Math.abs(b.netInr).toFixed(0)}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* UPI QR Modal */}
      <Dialog.Root open={!!qrTransfer} onOpenChange={(o) => !o && setQrTransfer(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-sm -translate-y-1/2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center shadow-2xl">
            <Dialog.Title className="font-display text-lg font-bold">
              UPI Payment (where supported)
            </Dialog.Title>
            {qrTransfer && (
              <>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Pay {qrTransfer.toName} ({qrTransfer.toUpiId || "campus.demo@upi"}) — ₹
                  {qrTransfer.amountInr.toFixed(2)}
                </p>
                <div className="mx-auto mt-4 inline-flex rounded-2xl bg-white p-4">
                  <QRCodeSVG
                    value={buildUpiDeepLink({
                      pa: qrTransfer.toUpiId || "campus.demo@upi",
                      pn: qrTransfer.toName,
                      am: qrTransfer.amountInr,
                      tn: activeGroup?.name ?? "CampusLife 360",
                    })}
                    size={168}
                  />
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  <a
                    href={buildUpiDeepLink({
                      pa: qrTransfer.toUpiId || "campus.demo@upi",
                      pn: qrTransfer.toName,
                      am: qrTransfer.amountInr,
                      tn: activeGroup?.name ?? "CampusLife 360",
                    })}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
                  >
                    Open UPI App (where supported)
                  </a>
                  <button
                    type="button"
                    onClick={() => handleSettle(qrTransfer)}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold"
                  >
                    Mark Settled &amp; Celebrate
                  </button>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* New Group Modal */}
      <Dialog.Root open={newGroupOpen} onOpenChange={setNewGroupOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
          <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-md -translate-y-1/2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <Dialog.Title className="font-display text-lg font-bold">
                Create Split Group
              </Dialog.Title>
              <Dialog.Close asChild>
                <button type="button" aria-label="Close" className="p-1 text-[var(--text-secondary)]">
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
            <form onSubmit={handleCreateGroup} className="mt-4 space-y-3">
              <input
                required
                placeholder="Group name (e.g., Carter Road Outing)"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm"
              />
              <select
                aria-label="Group kind"
                value={groupKind}
                onChange={(e) => setGroupKind(e.target.value as "outing" | "pg" | "fest")}
                className="min-h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm"
              >
                <option value="outing">Outing / Canteen</option>
                <option value="pg">PG / Flat</option>
                <option value="fest">Fest Committee</option>
              </select>
              <textarea
                rows={3}
                aria-label="Members and UPI IDs"
                value={membersText}
                onChange={(e) => setMembersText(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-xs"
              />
              <button
                type="submit"
                className="min-h-11 w-full rounded-xl bg-[var(--accent-bg)] text-sm font-semibold text-[var(--accent-fg)]"
              >
                Create Group
              </button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
