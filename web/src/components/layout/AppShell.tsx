"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  Briefcase,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  Home,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { DemoModeDrawer } from "@/components/layout/DemoModeDrawer";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { DemoDataBadge } from "@/components/shared/Badges";
import { cn } from "@/lib/utils";

const PRIMARY_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/split", label: "Split", icon: Users },
  { href: "/coach", label: "UPI Coach", icon: Wallet },
];

const SECONDARY_NAV = [
  { href: "/career", label: "AI Career Lab", icon: FileSearch },
  { href: "/internhub", label: "InternHub", icon: Briefcase },
  { href: "/privacy", label: "Privacy Center", icon: ShieldCheck },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-card)] lg:flex",
          collapsed ? "w-20" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-bg)] font-display text-sm font-medium text-[var(--accent-fg)]">
              360
            </span>
            {!collapsed && (
              <span className="truncate font-display text-base font-bold tracking-tight">
                CampusLife 360
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-muted)]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1 p-3">
          {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]",
                  active
                    ? "bg-[var(--bg-muted)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="border-t border-[var(--border-subtle)] p-4">
            <div className="rounded-lg bg-[var(--bg-muted)] p-3 text-xs text-[var(--text-secondary)]">
              <div className="font-medium text-[var(--text-primary)]">Demo login</div>
              <p className="mt-1">NM College · Local SQLite</p>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div
        className={cn(
          "flex min-h-dvh flex-col pb-20 lg:pb-0",
          collapsed ? "lg:pl-20" : "lg:pl-64"
        )}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-base)] px-4 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-bg)] font-display text-xs font-medium text-[var(--accent-fg)]">
                360
              </span>
              <span className="font-display text-base font-medium">
                CampusLife 360
              </span>
            </Link>
            <DemoDataBadge className="hidden sm:inline-flex" />
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-[var(--text-secondary)] md:inline-flex">
              Demo Login: Aarav M.
            </span>
            <ThemeToggle />
            <DemoModeDrawer />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-1 py-1 lg:hidden"
      >
        {PRIMARY_NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-11 min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]",
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]"
                  : "text-[var(--text-secondary)]"
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <Dialog.Root open={moreOpen} onOpenChange={setMoreOpen}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              aria-label="Open more sections"
              className={cn(
                "flex min-h-11 min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]",
                SECONDARY_NAV.some((s) => pathname.startsWith(s.href)) &&
                  "bg-[var(--accent-soft)] text-[var(--accent-soft-fg)] font-semibold"
              )}
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>More</span>
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
            <Dialog.Content className="fixed inset-x-4 bottom-20 z-50 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <Dialog.Title className="font-display text-base font-medium">
                  Career, InternHub &amp; Privacy
                </Dialog.Title>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close menu"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-muted)]"
                  >
                    <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SECONDARY_NAV.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      className="flex min-h-12 items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm font-medium transition-colors duration-150 hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                    >
                      <Icon className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </nav>
    </div>
  );
}
