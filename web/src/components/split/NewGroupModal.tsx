"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AlertCircle, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";

interface MemberDraft {
  name: string;
  upiId: string;
}

interface NewGroupModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onCreateGroup: (payload: {
    name: string;
    kind: "outing" | "pg" | "fest";
    members: Array<{ name: string; upiId: string; isCurrentUser: boolean }>;
  }) => Promise<void>;
}

const DEFAULT_MEMBERS: MemberDraft[] = [
  { name: "Tanish (You)", upiId: "tanish.demo@okaxis" },
  { name: "Riya", upiId: "riya.demo@okicici" },
  { name: "Kabir", upiId: "" },
];

export function NewGroupModal({
  open,
  onOpenChange,
  isSubmitting,
  onCreateGroup,
}: NewGroupModalProps) {
  const [groupName, setGroupName] = useState("");
  const [groupKind, setGroupKind] = useState<"outing" | "pg" | "fest">("outing");
  const [members, setMembers] = useState<MemberDraft[]>(DEFAULT_MEMBERS);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedName = groupName.trim();
    const validMembers = members
      .map((m, idx) => ({
        name: m.name.trim(),
        upiId: m.upiId.trim(),
        isCurrentUser: idx === 0,
      }))
      .filter((m) => m.name.length > 0);

    if (trimmedName.length < 2) {
      setError("Group name must be at least 2 characters.");
      return;
    }
    if (validMembers.length < 2) {
      setError("Add at least 2 participants to split expenses.");
      return;
    }

    await onCreateGroup({
      name: trimmedName,
      kind: groupKind,
      members: validMembers,
    });
    setGroupName("");
    setMembers(DEFAULT_MEMBERS);
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-h-[88dvh] max-w-md -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-popover)] focus:outline-none">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="font-display text-lg font-semibold">
                Create Split Group
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Add at least 2 participants. UPI IDs enable QR/deep links; leave blank for simulated
                settlement tracking.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close create group modal"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="new-group-name"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Group name
              </label>
              <input
                id="new-group-name"
                required
                placeholder="e.g., Carter Road Outing"
                value={groupName}
                onChange={(e) => {
                  setGroupName(e.target.value);
                  setError(null);
                }}
                className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="new-group-kind"
                className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
              >
                Category
              </label>
              <select
                id="new-group-kind"
                value={groupKind}
                onChange={(e) => setGroupKind(e.target.value as "outing" | "pg" | "fest")}
                className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm"
              >
                <option value="outing">Outing / Canteen</option>
                <option value="pg">PG / Flat</option>
                <option value="fest">Fest Committee</option>
              </select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Participants ({members.length})
                </span>
                <button
                  type="button"
                  onClick={() => setMembers((prev) => [...prev, { name: "", upiId: "" }])}
                  className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 text-xs font-semibold hover:bg-[var(--bg-muted)]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add participant
                </button>
              </div>

              {members.map((m, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    aria-label={`Participant ${idx + 1} name`}
                    placeholder={idx === 0 ? "Your name" : `Participant ${idx + 1}`}
                    value={m.name}
                    onChange={(e) =>
                      setMembers((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                      )
                    }
                    className="col-span-5 min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 text-xs"
                  />
                  <input
                    aria-label={`Participant ${idx + 1} UPI ID`}
                    placeholder="name@upi (optional)"
                    value={m.upiId}
                    onChange={(e) =>
                      setMembers((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, upiId: e.target.value } : row))
                      )
                    }
                    className="col-span-5 min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 font-mono text-xs"
                  />
                  <button
                    type="button"
                    disabled={members.length <= 2}
                    aria-label={`Remove participant ${idx + 1}`}
                    onClick={() => setMembers((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-2 inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-rose-600/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-800 dark:text-[#FB7185]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 w-full rounded-lg bg-[var(--accent-bg)] text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isSubmitting ? "Creating group..." : "Create Group"}
            </button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
