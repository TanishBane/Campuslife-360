"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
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
import { Fragment, useState, type ReactNode } from "react";
import { DemoModeDrawer } from "@/components/layout/DemoModeDrawer";
import { NotificationsPopover } from "@/components/layout/NotificationsPopover";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ProfileAvatar } from "@/components/shared/ProfileAvatar";
import type { DashboardData } from "@/db/repositories/dashboard.repo";
import { cn } from "@/lib/utils";

const CORE_NAV = [
  { href: "/", label: "Home", mobileLabel: "Home", icon: Home, accent: "var(--text-primary)" },
  {
    href: "/attendance",
    label: "Smart Attendance",
    mobileLabel: "Attend",
    icon: CalendarCheck,
    accent: "var(--feat-attendance)",
  },
  {
    href: "/coach",
    label: "Smart UPI Coach",
    mobileLabel: "Coach",
    icon: Wallet,
    accent: "var(--feat-coach)",
  },
  {
    href: "/split",
    label: "Campus Split",
    mobileLabel: "Split",
    icon: Users,
    accent: "var(--feat-split)",
  },
];

const GROWTH_NAV = [
  { href: "/career", label: "AI Career Lab", icon: FileSearch, accent: "var(--feat-career)" },
  {
    href: "/internhub",
    label: "Verified InternHub",
    icon: Briefcase,
    accent: "var(--feat-internhub)",
  },
];

const SYSTEM_NAV = [
  { href: "/settings", label: "Settings", icon: Settings, accent: "var(--text-secondary)" },
  { href: "/privacy", label: "Privacy Center", icon: ShieldCheck, accent: "var(--text-secondary)" },
];

interface BreadcrumbItem {
  label: string;
  href?: string;
}

function getRouteMeta(pathname: string): {
  title: string;
  breadcrumbs: BreadcrumbItem[];
  quickAction?: { label: string; href: string };
} {
  if (pathname === "/") {
    return {
      title: "Command Centre",
      breadcrumbs: [{ label: "Home" }],
    };
  }
  if (pathname === "/attendance") {
    return {
      title: "Smart Attendance",
      breadcrumbs: [{ label: "Home", href: "/" }, { label: "Attendance" }],
      quickAction: { label: "Timetable", href: "/attendance/timetable" },
    };
  }
  if (pathname === "/attendance/timetable") {
    return {
      title: "Weekly Timetable",
      breadcrumbs: [
        { label: "Home", href: "/" },
        { label: "Attendance", href: "/attendance" },
        { label: "Timetable" },
      ],
    };
  }
  if (pathname === "/attendance/history") {
    return {
      title: "Attendance History",
      breadcrumbs: [
        { label: "Home", href: "/" },
        { label: "Attendance", href: "/attendance" },
        { label: "History" },
      ],
    };
  }
  if (pathname === "/coach") {
    return {
      title: "Smart UPI Coach",
      breadcrumbs: [{ label: "Home", href: "/" }, { label: "UPI Coach" }],
    };
  }
  if (pathname === "/split") {
    return {
      title: "Campus Split",
      breadcrumbs: [{ label: "Home", href: "/" }, { label: "Campus Split" }],
    };
  }
  if (pathname === "/career") {
    return {
      title: "AI Career Lab",
      breadcrumbs: [{ label: "Home", href: "/" }, { label: "Career Lab" }],
    };
  }
  if (pathname === "/internhub") {
    return {
      title: "Verified InternHub",
      breadcrumbs: [{ label: "Home", href: "/" }, { label: "InternHub" }],
    };
  }
  if (pathname.startsWith("/internhub/")) {
    return {
      title: "Internship Details",
      breadcrumbs: [
        { label: "Home", href: "/" },
        { label: "InternHub", href: "/internhub" },
        { label: "Listing" },
      ],
    };
  }
  if (pathname === "/privacy") {
    return {
      title: "Privacy Center",
      breadcrumbs: [
        { label: "Home", href: "/" },
        { label: "Settings", href: "/settings" },
        { label: "Privacy" },
      ],
    };
  }
  if (pathname === "/settings") {
    return {
      title: "Settings",
      breadcrumbs: [{ label: "Home", href: "/" }, { label: "Settings" }],
      quickAction: { label: "Privacy", href: "/privacy" },
    };
  }
  return {
    title: "CampusLife 360",
    breadcrumbs: [{ label: "Home", href: "/" }],
  };
}

function isRouteActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const { data: dashboardData } = useQuery<DashboardData | null>({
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

  const shortName = dashboardData?.profile?.name || "Tanish";
  const fullName =
    dashboardData?.profile?.fullName?.replace(/\s*\(Demo\)\s*/i, "").trim() || "Tanish Sharma";
  const branchLabel = dashboardData?.profile?.branch || "NM College · Demo";

  const meta = getRouteMeta(pathname);
  const moreNavItems = [...GROWTH_NAV, ...SYSTEM_NAV];
  const moreActive = moreNavItems.some((item) => isRouteActive(pathname, item.href));

  return (
    <div className="min-h-dvh bg-[var(--bg-base)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--accent-bg)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--accent-fg)]"
      >
        Skip to main content
      </a>

      {/* Desktop Collapsible Pixel HUD Sidebar */}
      <aside
        aria-label="Desktop sidebar"
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden flex-col border-r-2 border-[var(--border-subtle)] bg-[var(--bg-elevated)] transition-[width] duration-150 lg:flex",
          collapsed ? "w-[72px]" : "w-60"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b-2 border-[var(--border-subtle)] px-3">
          <Link
            href="/"
            className="flex min-h-10 items-center gap-2.5 overflow-hidden px-1"
          >
            <span className="retro flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[var(--border-strong)] bg-[var(--accent-bg)] text-[10px] font-bold text-[var(--accent-fg)] shadow-[2px_2px_0_0_#000]">
              360
            </span>
            {!collapsed && (
              <span className="truncate font-display text-sm font-bold uppercase tracking-wider">
                Campus 360
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
          {[
            { label: "Workspace", items: CORE_NAV },
            { label: "Career", items: GROWTH_NAV },
            { label: "Preferences", items: SYSTEM_NAV },
          ].map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <div className="mb-1.5 px-2.5 font-display text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)]">
                  [{group.label}]
                </div>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active = isRouteActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "relative flex min-h-9 items-center gap-2.5 border-2 px-2.5 text-xs transition-colors",
                        collapsed && "justify-center px-0",
                        active
                          ? "border-[var(--border-strong)] bg-[var(--accent-bg)] font-bold text-[var(--accent-fg)] shadow-[2px_2px_0_0_#000]"
                          : "border-transparent text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
                      )}
                    >
                      <Icon
                        className="h-4 w-4 shrink-0"
                        style={{ color: active ? "var(--accent-fg)" : item.accent }}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-2.5">
          <Link
            href="/settings"
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-lg p-1.5 transition-colors hover:bg-[var(--bg-muted)]",
              collapsed && "justify-center"
            )}
          >
            <ProfileAvatar className="h-8 w-8" />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                  {fullName}
                </div>
                <div className="truncate text-[11px] text-[var(--text-tertiary)]">
                  {branchLabel}
                </div>
              </div>
            )}
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={cn(
          "flex min-h-dvh flex-col pb-24 transition-[padding-left] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] lg:pb-0",
          collapsed ? "lg:pl-[72px]" : "lg:pl-60"
        )}
      >
        {/* Clean Contextual Top Bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b-2 border-[var(--border-subtle)] bg-[var(--bg-base)] px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              aria-label="CampusLife 360 Home"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-lg lg:hidden"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--accent-bg)] font-display text-xs font-bold text-[var(--accent-fg)]">
                360
              </span>
            </Link>

            <div className="min-w-0">
              <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs text-[var(--text-secondary)] sm:flex">
                {meta.breadcrumbs.map((crumb, idx) => (
                  <Fragment key={crumb.label}>
                    {idx > 0 && <span aria-hidden="true">/</span>}
                    {crumb.href ? (
                      <Link
                        href={crumb.href}
                        className="transition-colors hover:text-[var(--text-primary)]"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="font-medium text-[var(--text-primary)]">{crumb.label}</span>
                    )}
                  </Fragment>
                ))}
              </nav>
              <div className="truncate font-display text-sm font-semibold text-[var(--text-primary)] sm:hidden">
                {meta.title}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {meta.quickAction && (
              <Link
                href={meta.quickAction.href}
                className="hidden min-h-9 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)] sm:inline-flex"
              >
                {meta.quickAction.label}
              </Link>
            )}

            <NotificationsPopover />
            <ThemeToggle />
            <DemoModeDrawer />

            <Link
              href="/settings"
              aria-label="Open student profile and settings"
              className="hidden min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] pr-3 pl-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)] md:inline-flex"
            >
              <ProfileAvatar className="h-7 w-7" />
              <span className="max-w-24 truncate">{shortName}</span>
            </Link>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (360px ergonomic 5-column grid, >=44x44px touch targets) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1 border-t-2 border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        {CORE_NAV.map((item) => {
          const active = isRouteActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[11px] font-medium transition-colors",
                active
                  ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent-soft-fg)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="truncate">{item.mobileLabel}</span>
            </Link>
          );
        })}

        <Dialog.Root open={moreOpen} onOpenChange={setMoreOpen}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              aria-label="Open more sections"
              aria-expanded={moreOpen}
              className={cn(
                "flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[11px] font-medium transition-colors",
                moreActive
                  ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent-soft-fg)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              <Menu className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>More</span>
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55" />
            <Dialog.Content className="fixed inset-x-3 bottom-20 z-50 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-4 shadow-[var(--shadow-popover)]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <Dialog.Title className="font-display text-sm font-semibold">
                    Career &amp; Preferences
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-[var(--text-secondary)]">
                    Additional CampusLife 360 modules
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close menu"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {moreNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-12 items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "border-[var(--accent-bg)]/30 bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-muted)]"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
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
