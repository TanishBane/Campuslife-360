"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bell,
  CalendarCheck,
  CheckCircle2,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import type { DashboardData } from "@/db/repositories/dashboard.repo";

const ICON_BY_KIND = {
  attendance_review: CalendarCheck,
  attendance_risk: AlertTriangle,
  split_settlement: Users,
  budget_nudge: Wallet,
} as const;

export function NotificationsPopover() {
  const { data } = useQuery<DashboardData | null>({
    queryKey: ["dashboard-summary"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/dashboard");
        if (!res.ok) return null;
        return res.json();
      } catch {
        return null;
      }
    },
    retry: false,
  });

  const items = data?.notifications ?? [];
  const count = items.length;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={
            count > 0
              ? `Notifications (${count} actionable items)`
              : "Notifications (all caught up)"
          }
          title="Notifications"
          className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
        >
          <Bell className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          {count > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[var(--accent-bg)] ring-2 ring-[var(--bg-card)]"
            />
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-2 shadow-[var(--shadow-popover)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-2.5 py-2">
            <span className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              Actionable Updates
            </span>
            <span className="tabular-nums text-xs font-medium text-[var(--text-tertiary)]">
              {count}
            </span>
          </div>

          {items.length === 0 ? (
            <div className="flex items-start gap-2.5 px-2.5 py-4 text-xs text-[var(--text-secondary)]">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-bg)]"
                aria-hidden="true"
              />
              <span>
                All caught up. No pending attendance reviews, split settlements, or budget alerts.
              </span>
            </div>
          ) : (
            <div className="mt-1 space-y-1">
              {items.map((item) => {
                const Icon = ICON_BY_KIND[item.kind] ?? CalendarCheck;
                return (
                  <DropdownMenu.Item key={item.id} asChild>
                    <Link
                      href={item.href}
                      className="flex items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left outline-none transition-colors hover:bg-[var(--bg-muted)] focus:bg-[var(--bg-muted)]"
                    >
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-bg)]">
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[var(--text-primary)]">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-[var(--text-secondary)]">
                          {item.detail}
                        </span>
                      </span>
                    </Link>
                  </DropdownMenu.Item>
                );
              })}
            </div>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
