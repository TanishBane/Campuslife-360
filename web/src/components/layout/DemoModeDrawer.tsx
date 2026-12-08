"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Database, FlaskConical, MapPin, RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DemoDataBadge, PrototypeBadge } from "@/components/shared/Badges";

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

  const { data: demoState } = useQuery<DemoState>({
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

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open Demo Mode Controls (Ctrl+Shift+D)"
          title="Demo Mode Controls (Ctrl+Shift+D)"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
        >
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
        <Dialog.Content className="fixed right-4 bottom-4 left-4 z-50 mx-auto max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl md:top-1/2 md:bottom-auto md:-translate-y-1/2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="font-display text-lg font-bold">
                Demo Mode Controls
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-xs text-[var(--text-secondary)]">
                Instant presenter controls for the NM College competition walkthrough.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close Demo Mode"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <DemoDataBadge />
            <PrototypeBadge />
          </div>

          <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 p-3.5 text-xs">
            <div className="font-semibold text-[var(--text-primary)]">
              {demoState?.studentName ?? "Loading..."}
            </div>
            <div className="mt-0.5 text-[var(--text-secondary)]">
              {demoState?.collegeName ?? "NM College, Mumbai"}
            </div>
            <div className="mt-2 flex gap-4 tabular-nums text-[var(--text-secondary)]">
              <span>Subjects: {demoState?.subjectCount ?? 0}</span>
              <span>Pending reviews: {demoState?.pendingReviewCount ?? 0}</span>
              <span>Day +{demoState?.demoDayOffset ?? 0}</span>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() =>
                mutation.mutate({
                  action: "toggle_presence",
                  enabled: !(demoState?.simulateCampusPresence ?? false),
                })
              }
              className="flex min-h-11 w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-left text-sm font-medium transition hover:bg-[var(--bg-muted)]"
            >
              <span className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
                Simulate Campus Presence
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  demoState?.simulateCampusPresence
                    ? "bg-emerald-500/20 text-emerald-600 dark:text-[#34d399]"
                    : "bg-[var(--bg-muted)] text-[var(--text-secondary)]"
                }`}
              >
                {demoState?.simulateCampusPresence ? "On Campus" : "Off"}
              </span>
            </button>
            <p className="px-1 text-[11px] text-[var(--text-secondary)]">
              Web location only works while the app is open (no background tracking). It prepares
              suggested entries—never proof of classroom presence.
            </p>

            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ action: "advance_day" })}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-medium transition hover:bg-[var(--bg-muted)]"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Advance Day (+1 scheduled session batch)
            </button>

            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ action: "seed" })}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-xl bg-[var(--accent-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-90"
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              Load / Restore NM College Seed Data
            </button>

            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ action: "reset" })}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-rose-500/30 px-4 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-500/10 dark:text-[#fb7185]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset All Local Data
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
