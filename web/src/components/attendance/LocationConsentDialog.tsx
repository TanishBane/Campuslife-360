"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { MapPin, ShieldCheck, X } from "lucide-react";

export function LocationConsentDialog({
  open,
  onOpenChange,
  onGrant,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGrant: () => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
        <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-md -translate-y-1/2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <Dialog.Title className="font-display text-lg font-bold">
                Campus Proximity Opt-In
              </Dialog.Title>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close consent dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="mt-4 space-y-2.5 text-xs text-[var(--text-secondary)]">
            <p className="font-medium text-[var(--text-primary)]">
              Web location only works while the app is open (no background tracking).
            </p>
            <p>
              • <strong>Minimum data:</strong> Only a boolean campus-proximity signal is stored for
              24 hours—never continuous GPS coordinates or trails.
            </p>
            <p>
              • <strong>Scheduled windows only:</strong> Checked only around your saved timetable
              lectures.
            </p>
            <p>
              • <strong>Not classroom proof:</strong> GPS proximity prepares <em>suggested</em>{" "}
              entries only. Nothing updates your attendance until you confirm in End-of-Day review.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                onGrant();
                onOpenChange(false);
              }}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Enable Foreground Check
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium"
            >
              Use Manual Mode Instead
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
