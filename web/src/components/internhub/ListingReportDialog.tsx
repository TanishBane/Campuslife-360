"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AlertCircle, Loader2, ShieldAlert, X } from "lucide-react";
import type { InternListingView } from "@/db/repositories/internhub.repo";

interface ListingReportDialogProps {
  target: InternListingView | null;
  reason: string;
  onReasonChange: (reason: string) => void;
  onClose: () => void;
  onSubmit: () => void;
  isPending: boolean;
  errorMessage: string | null;
}

const PRESET_REASONS = [
  "Requests upfront fee or training deposit",
  "Uses free personal email instead of company domain",
  "Unrealistic stipend or vague job duties",
];

export function ListingReportDialog({
  target,
  reason,
  onReasonChange,
  onClose,
  onSubmit,
  isPending,
  errorMessage,
}: ListingReportDialogProps) {
  const trimmedTooShort = reason.trim().length < 3;

  return (
    <Dialog.Root open={!!target} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs" />
        <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-md -translate-y-1/2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-popover)] focus:outline-none">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="flex items-center gap-2 font-display text-base font-semibold text-[var(--text-primary)]">
                <ShieldAlert className="h-4 w-4 text-rose-500" aria-hidden="true" />
                Report Listing for Scrutiny
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-xs text-[var(--text-secondary)]">
                {target?.title} · {target?.company}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close report dialog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {PRESET_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onReasonChange(preset)}
                  className="min-h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="internhub-report-reason"
                className="block text-xs font-medium text-[var(--text-primary)]"
              >
                Why does this listing need scrutiny?
              </label>
              <textarea
                id="internhub-report-reason"
                rows={3}
                value={reason}
                onChange={(e) => onReasonChange(e.target.value)}
                placeholder="Describe suspicious fee requests, mismatched email domain, or unrealistic claims..."
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-[#fb7185]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="min-h-11 rounded-lg border border-[var(--border-subtle)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                >
                  Cancel
                </button>
              </Dialog.Close>
              <button
                type="button"
                disabled={isPending || trimmedTooShort}
                aria-busy={isPending}
                onClick={onSubmit}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-rose-600 px-5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {isPending ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
