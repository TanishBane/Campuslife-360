"use client";

import { motion } from "framer-motion";
import type { AttendanceStatusBand } from "@/lib/domain/attendance-math";

const STROKE_BY_STATUS: Record<AttendanceStatusBand, string> = {
  safe: "#34d399",
  watch: "#fbbf24",
  danger: "#fb7185",
  no_data: "#64748b",
};

export function AttendanceRing({
  percentage,
  status,
  size = 84,
  strokeWidth = 8,
}: {
  percentage: number | null;
  status: AttendanceStatusBand;
  size?: number;
  strokeWidth?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = percentage === null ? 0 : Math.max(0, Math.min(100, percentage));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-muted)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={STROKE_BY_STATUS[status]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute font-display text-sm font-bold tabular-nums">
        {percentage === null ? "—" : `${percentage.toFixed(0)}%`}
      </span>
    </div>
  );
}
