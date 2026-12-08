"use client";

import { motion } from "framer-motion";
import { StatusPill } from "@/components/shared";

function getScoreTier(score: number): {
  label: string;
  stroke: string;
  status: "safe" | "watch" | "danger";
} {
  if (score >= 75) {
    return {
      label: "Strong Match",
      stroke: "#34d399",
      status: "safe",
    };
  }
  if (score >= 50) {
    return {
      label: "Needs Polish",
      stroke: "#fbbf24",
      status: "watch",
    };
  }
  return {
    label: "Low Match",
    stroke: "#fb7185",
    status: "danger",
  };
}

export function AtsScoreRing({
  score,
  size = 112,
  strokeWidth = 8,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const tier = getScoreTier(clamped);

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div
        className="relative inline-flex shrink-0 items-center justify-center"
        style={{ width: size, height: size }}
        role="img"
        aria-label={`Overall ATS score ${clamped} percent, ${tier.label}`}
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
            stroke={tier.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.65, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
            {clamped}%
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
            ATS Match
          </span>
        </div>
      </div>

      <StatusPill status={tier.status} label={tier.label} size="sm" />
    </div>
  );
}
