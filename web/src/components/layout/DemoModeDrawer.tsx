"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarPlus,
  Database,
  FlaskConical,
  Loader2,
  MapPin,
  RotateCcw,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { DemoDataBadge, PrototypeBadge } from "@/components/shared/Badges";
import { StatusPill } from "@/components/shared/StatusPill";

interface DemoState {
  studentName: string;
  collegeName: string;
  simulateCampusPresence: boolean;
  demoDayOffset: number;
  subjectCount: number;
  pendingReviewCount: number;
}

export function DemoModeDrawer() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const { data: demoState, isLoading } = useQuery<DemoState>({
    queryKey: ["demo-state"],
    queryFn: async () => {
      const res = await fetch("/api/demo");
      if (!res.ok) throw new Error("Failed to fetch demo state");
      return res.json();
    },
  });

  const mutation = useMutation({
    mutationFn: async (
      payload:
        | { action: "seed" | "reset" | "advance_day" }
        | { action: "toggle_presence"; enabled: boolean }
    ) => {
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Demo action failed");
      return res.json() as Promise<DemoState>;
    },
    onSuccess: (next) => {
      queryClient.setQueryData(["demo-state"], next);
      queryClient.invalidateQueries();
    },
  });

  const presenceOn = demoState?.simulateCampusPresence ?? false;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open Demo Mode Controls (Ctrl+Shift+D)"
          title="Demo Mode Controls (Ctrl+Shift+D)"
          className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
        >
          <FlaskConical className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          {presenceOn && (
            <span
              aria-hidden="true"
              className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[var(--accent-bg)] ring-2 ring-[var(--bg-card)]"
            />
          )}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
        <Dialog.Content className="fixed right-3 bottom-3 left-3 z-50 mx-auto max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-popover)] sm:p-6 md:top-1/2 md:right-4 md:bottom-auto md:left-4 md:-translate-y-1/2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)]">
                Demo Mode Controls
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Presenter controls for the NM College walkthrough (Ctrl+Shift+D).
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close Demo Mode"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <DemoDataBadge />
            <PrototypeBadge />
          </div>

          <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-[var(--text-primary)]">
                {isLoading ? "Loading demo profile..." : (demoState?.studentName ?? "Demo Student")}
              </div>
              <StatusPill
                status={presenceOn ? "safe" : "neutral"}
                label={presenceOn ? "On Campus" : "Presence Off"}
              />
            </div>
            <div className="mt-0.5 text-[var(--text-secondary)]">
              {demoState?.collegeName ?? "NM College, Vile Parle West, Mumbai"}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 tabular-nums text-[var(--text-secondary)]">
              <span>Subjects: {demoState?.subjectCount ?? 0}</span>
              <span>Pending reviews: {demoState?.pendingReviewCount ?? 0}</span>
              <span>Day +{demoState?.demoDayOffset ?? 0}</span>
            </div>
          </div>

          {mutation.isError && (
            <div
              role="alert"
              className="mt-3 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-[#fb7185]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Could not update demo state. Check local server connection and try again.</span>
            </div>
          )}

          <div className="mt-4 space-y-2" aria-busy={mutation.isPending}>
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() =>
                mutation.mutate({
                  action: "toggle_presence",
                  enabled: !presenceOn,
                })
              }
              className="flex min-h-11 w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-left text-sm font-medium transition-colors hover:bg-[var(--bg-muted)] disabled:opacity-60"
            >
              <span className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[var(--accent-bg)]" aria-hidden="true" />
                <span>Simulate Campus Presence</span>
              </span>
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {presenceOn ? "Turn Off" : "Turn On"}
              </span>
            </button>
            <p className="px-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              Web location only works while the app is open (no background tracking). It prepares
              suggested entries during scheduled class windows and never claims proof of classroom
              presence.
            </p>

            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ action: "advance_day" })}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] px-3.5 py-2 text-sm font-medium transition-colors hover:bg-[var(--bg-muted)] disabled:opacity-60"
            >
              {mutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <CalendarPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>Advance Day (+1 scheduled session batch)</span>
            </button>

            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ action: "seed" })}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-lg bg-[var(--accent-bg)] px-3.5 py-2 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <Database className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Load / Restore NM College Seed Data</span>
            </button>

            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ action: "reset" })}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-lg border border-rose-500/30 px-3.5 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-500/10 disabled:opacity-60 dark:text-[#fb7185]"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Reset All Local Data</span>
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
