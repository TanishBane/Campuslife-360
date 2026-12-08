"use client";

import { motion, useMotionValue, useTransform } from "framer-motion";
import { Ban, Check, MapPin, X } from "lucide-react";
import type { PendingReviewItem } from "@/db/repositories/attendance.repo";

export function SwipeReviewCard({
  item,
  disabled,
  onConfirm,
}: {
  item: PendingReviewItem;
  disabled?: boolean;
  onConfirm: (entryId: number, status: "present" | "absent" | "cancelled") => void;
}) {
  const x = useMotionValue(0);
  const bgOpacityPresent = useTransform(x, [0, 90], [0, 1]);
  const bgOpacityAbsent = useTransform(x, [-90, 0], [1, 0]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/40">
      {/* Swipe hint layers */}
      <motion.div
        style={{ opacity: bgOpacityPresent }}
        className="pointer-events-none absolute inset-0 flex items-center justify-start bg-emerald-500/20 px-5 text-xs font-semibold text-emerald-500"
      >
        Swipe right → Present
      </motion.div>
      <motion.div
        style={{ opacity: bgOpacityAbsent }}
        className="pointer-events-none absolute inset-0 flex items-center justify-end bg-rose-500/20 px-5 text-xs font-semibold text-rose-400"
      >
        Absent ← Swipe left
      </motion.div>

      <motion.div
        drag="x"
        dragConstraints={{ left: -120, right: 120 }}
        dragElastic={0.25}
        style={{ x }}
        onDragEnd={(_, info) => {
          if (disabled) return;
          if (info.offset.x > 85) {
            onConfirm(item.entryId, "present");
          } else if (info.offset.x < -85) {
            onConfirm(item.entryId, "absent");
          }
        }}
        className="relative z-10 flex flex-col justify-between gap-3 rounded-2xl bg-[var(--bg-card)] p-4 sm:flex-row sm:items-center"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-[11px] font-semibold">
              {item.subjectCode}
            </span>
            <span className="text-sm font-semibold">{item.subjectName}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-soft-fg)]">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {item.source === "geofence"
                ? "Campus proximity signal"
                : item.source === "manual"
                  ? "Manual schedule"
                  : "Demo suggestion"}
            </span>
          </div>
          <p className="text-xs tabular-nums text-[var(--text-secondary)]">
            {item.sessionDate} • {item.startTime}–{item.endTime} • {item.room || "Campus"} • Drag
            card or tap below
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onConfirm(item.entryId, "present")}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/30 dark:text-[#34d399]"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Present
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onConfirm(item.entryId, "absent")}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/25 dark:text-[#fb7185]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Absent
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onConfirm(item.entryId, "cancelled")}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-muted)]"
          >
            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
            Cancelled
          </button>
        </div>
      </motion.div>
    </div>
  );
}
