"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Clock, Eye, MapPin, ShieldCheck, X } from "lucide-react";

export function LocationConsentDialog({
  open,
  onOpenChange,
  onGrant,
  isPending = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGrant: () => void;
  isPending?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs" />
        <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-h-[85dvh] max-w-md -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xl focus:outline-none">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
                <MapPin className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <Dialog.Title className="font-display text-base font-semibold tracking-tight">
                  Campus Proximity Opt-In
                </Dialog.Title>
                <Dialog.Description className="text-xs text-[var(--text-secondary)]">
                  Foreground-only check · No background tracking
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close consent dialog"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-xs leading-relaxed text-[var(--text-primary)]">
            <strong>Honest web boundary:</strong> Web location only runs while CampusLife 360 is
            open (zero background tracking) and cannot prove classroom presence.
          </div>

          <ul className="mt-4 space-y-3 text-xs text-[var(--text-secondary)]">
            <li className="flex items-start gap-2.5">
              <Eye className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-soft-fg)]" aria-hidden="true" />
              <div>
                <span className="font-medium text-[var(--text-primary)]">Minimum data:</span>{" "}
                Stores only a boolean campus-proximity signal for 24 hours—never raw GPS
                coordinates or location trails.
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-soft-fg)]" aria-hidden="true" />
              <div>
                <span className="font-medium text-[var(--text-primary)]">
                  Scheduled windows only:
                </span>{" "}
                Checked only when triggered around your saved lecture windows vs the configured
                campus geofence.
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-soft-fg)]"
                aria-hidden="true"
              />
              <div>
                <span className="font-medium text-[var(--text-primary)]">
                  Confirmation required:
                </span>{" "}
                Proximity prepares <em>suggested</em> entries only. You confirm or correct every
                session before attendance counts update.
              </div>
            </li>
          </ul>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                onGrant();
                onOpenChange(false);
              }}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Enable Foreground Check
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
            >
              Use Manual Mode
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
