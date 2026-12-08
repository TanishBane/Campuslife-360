"use client";

import { AlertTriangle, BarChart3, CheckCircle2, ShieldAlert, Table2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/shared";

export interface CategoryBreakdownItem {
  category: string;
  label: string;
  spentInr: number;
  limitInr: number;
}

interface SpendBreakdownChartProps {
  breakdown: CategoryBreakdownItem[];
}

function getCategoryStatus(spent: number, limit: number): "safe" | "watch" | "danger" {
  if (limit <= 0) return spent > 0 ? "watch" : "safe";
  const ratio = spent / limit;
  if (ratio >= 1) return "danger";
  if (ratio >= 0.75) return "watch";
  return "safe";
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: CategoryBreakdownItem }>;
  isDark: boolean;
}

function CustomSpendTooltip({ active, payload, isDark }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  const pct = item.limitInr > 0 ? Math.round((item.spentInr / item.limitInr) * 100) : 0;
  const status = getCategoryStatus(item.spentInr, item.limitInr);

  return (
    <div
      className={`rounded-lg border p-3 text-xs shadow-lg ${
        isDark
          ? "border-white/15 bg-[#11161F] text-[#F3F4F6]"
          : "border-black/10 bg-white text-[#111827]"
      }`}
    >
      <div className="font-display text-sm font-semibold">{item.label}</div>
      <div className="mt-1.5 space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className={isDark ? "text-[#9CA3AF]" : "text-[#4B5563]"}>Spent</span>
          <span className="font-semibold">₹{item.spentInr.toLocaleString("en-IN")}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className={isDark ? "text-[#9CA3AF]" : "text-[#4B5563]"}>Monthly limit</span>
          <span className="font-semibold">₹{item.limitInr.toLocaleString("en-IN")}</span>
        </div>
        {item.limitInr > 0 && (
          <div className="flex items-center justify-between gap-4 border-t border-current/10 pt-1">
            <span className={isDark ? "text-[#9CA3AF]" : "text-[#4B5563]"}>Usage</span>
            <span
              className={`font-semibold ${
                status === "danger"
                  ? "text-rose-600 dark:text-[#FB7185]"
                  : status === "watch"
                    ? "text-amber-600 dark:text-[#FBBF24]"
                    : "text-emerald-700 dark:text-[#34D399]"
              }`}
            >
              {pct}% ({status === "danger" ? "Over cap" : status === "watch" ? "Near cap" : "Safe"})
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function SpendBreakdownChart({ breakdown }: SpendBreakdownChartProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [viewMode, setViewMode] = useState<"chart" | "table">("chart");

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = !mounted || resolvedTheme !== "light";
  const axisColor = isDark ? "#9CA3AF" : "#4B5563";
  const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(17,24,39,0.08)";
  const limitColor = isDark ? "#334155" : "#CBD5E1";

  const getBarColor = (item: CategoryBreakdownItem) => {
    const status = getCategoryStatus(item.spentInr, item.limitInr);
    if (status === "danger") return isDark ? "#FB7185" : "#E11D48";
    if (status === "watch") return isDark ? "#FBBF24" : "#D97706";
    return isDark ? "#2DD4BF" : "#0F766E";
  };

  const totalSpent = breakdown.reduce((s, b) => s + b.spentInr, 0);
  const totalLimit = breakdown.reduce((s, b) => s + b.limitInr, 0);

  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight">
            Spend vs. Category Limits
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Safe (&lt;75%), Watch (75–99%), or Over limit (100%+) across all 6 categories.
          </p>
        </div>

        <div
          className="inline-flex gap-1 rounded-lg bg-[var(--bg-muted)] p-1"
          role="group"
          aria-label="Spending breakdown view"
        >
          <button
            type="button"
            aria-pressed={viewMode === "chart"}
            onClick={() => setViewMode("chart")}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors ${
              viewMode === "chart"
                ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            Chart
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "table"}
            onClick={() => setViewMode("table")}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors ${
              viewMode === "table"
                ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            Table
          </button>
        </div>
      </div>

      {totalSpent === 0 && viewMode === "chart" && (
        <div className="mt-3 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-base)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
          No expenses recorded yet this month — bars show your configured category budgets.
        </div>
      )}

      {viewMode === "chart" ? (
        <div className="mt-4">
          <div
            className="h-64 w-full min-w-0"
            role="img"
            aria-label={`Category spending bar chart: total spent ₹${totalSpent} across ₹${totalLimit} combined category limits. Switch to Table view for exact row breakdown.`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: axisColor }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: axisColor }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  cursor={{ fill: isDark ? "rgba(255,255,255,0.04)" : "rgba(17,24,39,0.04)" }}
                  content={<CustomSpendTooltip isDark={isDark} />}
                />
                <Bar dataKey="spentInr" name="Spent (₹)" radius={[4, 4, 0, 0]} maxBarSize={26}>
                  {breakdown.map((entry) => (
                    <Cell key={entry.category} fill={getBarColor(entry)} />
                  ))}
                </Bar>
                <Bar
                  dataKey="limitInr"
                  name="Limit (₹)"
                  fill={limitColor}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: isDark ? "#2DD4BF" : "#0F766E" }}
                aria-hidden="true"
              />
              Spent (Safe)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: isDark ? "#FBBF24" : "#D97706" }}
                aria-hidden="true"
              />
              Watch (&ge;75%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: isDark ? "#FB7185" : "#E11D48" }}
                aria-hidden="true"
              />
              Over Limit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: limitColor }}
                aria-hidden="true"
              />
              Monthly Limit
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Category
                </th>
                <th scope="col" className="py-2 px-3 text-right font-semibold">
                  Spent
                </th>
                <th scope="col" className="py-2 px-3 text-right font-semibold">
                  Limit
                </th>
                <th scope="col" className="py-2 pl-3 text-right font-semibold">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {breakdown.map((row) => {
                const status = getCategoryStatus(row.spentInr, row.limitInr);
                const pct =
                  row.limitInr > 0 ? Math.round((row.spentInr / row.limitInr) * 100) : 0;
                return (
                  <tr key={row.category}>
                    <td className="py-2.5 pr-3 font-medium">{row.label}</td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                      ₹{row.spentInr.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[var(--text-secondary)]">
                      ₹{row.limitInr.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      {status === "danger" ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-[#FB7185]">
                          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                          Over ({pct}%)
                        </span>
                      ) : status === "watch" ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-[#FBBF24]">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          Watch ({pct}%)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-[#34D399]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Safe ({pct}%)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
