"use client";

import { motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Ban, Check, Clock, GripVertical, Loader2, MapPin, Sparkles, X } from "lucide-react";
import type { PendingReviewItem } from "@/db/repositories/attendance.repo";
import { cn } from "@/lib/utils";

const SOURCE_CONFIG: Record<
  PendingReviewItem["source"],
  { label: string; confidence: string; Icon: typeof MapPin }
> = {
  geofence: {
    label: "Campus proximity",
    confidence: "Signal: Within campus radius",
    Icon: MapPin,
  },
  manual: {
    label: "Manual schedule",
    confidence: "Queued from timetable",
    Icon: Clock,
  },
  demo: {
    label: "Demo suggestion",
    confidence: "Simulated session",
    Icon: Sparkles,
  },
};

export function SwipeReviewCard({
  item,
  disabled,
  pendingStatus,
  onConfirm,
}: {
  item: PendingReviewItem;
  disabled?: boolean;
  pendingStatus?: "present" | "absent" | "cancelled" | null;
  onConfirm: (entryId: number, status: "present" | "absent" | "cancelled") => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const x = useMotionValue(0);
  const bgOpacityPresent = useTransform(x, [12, 85], [0, 1]);
  const bgOpacityAbsent = useTransform(x, [-85, -12], [1, 0]);
  const sourceMeta = SOURCE_CONFIG[item.source];
  const SourceIcon = sourceMeta.Icon;
  const isBusy = Boolean(disabled || pendingStatus);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/50 transition-opacity",
        isBusy && "opacity-75"
      )}
    >
      {/* Swipe hint layers */}
      <motion.div
        style={{ opacity: bgOpacityPresent }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-start bg-emerald-500/15 px-5 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
      >
        <Check className="mr-1.5 h-4 w-4" />
        Release to mark Present
      </motion.div>
      <motion.div
        style={{ opacity: bgOpacityAbsent }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-end bg-rose-500/15 px-5 text-xs font-semibold text-rose-700 dark:text-rose-400"
      >
        Release to mark Absent
        <X className="ml-1.5 h-4 w-4" />
      </motion.div>

      <motion.div
        drag={isBusy || prefersReducedMotion ? false : "x"}
        dragConstraints={{ left: -120, right: 120 }}
        dragSnapToOrigin
        dragElastic={0.22}
        style={{ x }}
        onDragEnd={(_, info) => {
          if (isBusy) return;
          if (info.offset.x > 80) {
            onConfirm(item.entryId, "present");
          } else if (info.offset.x < -80) {
            onConfirm(item.entryId, "absent");
          }
        }}
        className="relative z-10 flex flex-col justify-between gap-3 rounded-xl bg-[var(--bg-card)] p-4 sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 items-start gap-2.5">
          {!prefersReducedMotion && (
            <span
              aria-hidden="true"
              className="mt-1 hidden shrink-0 cursor-grab text-[var(--text-secondary)]/60 sm:inline-flex"
              title="Drag right for Present or left for Absent"
            >
              <GripVertical className="h-4 w-4" />
            </span>
          )}

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 font-display text-[11px] font-semibold tracking-wide">
                {item.subjectCode}
              </span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {item.subjectName}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-soft-fg)]">
                <SourceIcon className="h-3 w-3" aria-hidden="true" />
                {sourceMeta.label}
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {sourceMeta.confidence}
              </span>
            </div>

            <p className="text-xs tabular-nums text-[var(--text-secondary)]">
              {item.sessionDate} · {item.startTime}–{item.endTime} · {item.room || "Campus"}
              {!prefersReducedMotion && (
                <span className="hidden sm:inline"> · Drag or tap to confirm</span>
              )}
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label={`Attendance actions for ${item.subjectName} on ${item.sessionDate}`}
          className="flex flex-wrap items-center gap-2 sm:shrink-0"
        >
          <button
            type="button"
            disabled={isBusy}
            aria-label={`Mark ${item.subjectName} on ${item.sessionDate} as Present`}
            onClick={() => onConfirm(item.entryId, "present")}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:text-emerald-400"
          >
            {pendingStatus === "present" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Present
          </button>

          <button
            type="button"
            disabled={isBusy}
            aria-label={`Mark ${item.subjectName} on ${item.sessionDate} as Absent`}
            onClick={() => onConfirm(item.entryId, "absent")}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:text-rose-400"
          >
            {pendingStatus === "absent" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Absent
          </button>

          <button
            type="button"
            disabled={isBusy}
            aria-label={`Mark ${item.subjectName} on ${item.sessionDate} as Cancelled`}
            onClick={() => onConfirm(item.entryId, "cancelled")}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pendingStatus === "cancelled" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Cancelled
          </button>
        </div>
      </motion.div>
    </div>
  );
}
