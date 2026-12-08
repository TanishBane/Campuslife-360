import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  FileSearch,
  Gamepad2,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { DemoDataBadge, PrototypeBadge } from "@/components/shared";
import { getHomeDashboard } from "@/db/repositories/dashboard.repo";

export const dynamic = "force-dynamic";

const PLATFORM_FEATURES = [
  {
    code: "01",
    title: "Smart Attendance",
    tagline: "Timetable OCR, end-of-day swipe review, and deterministic leave-impact math.",
    href: "/attendance",
    cta: "Open Attendance",
    icon: CalendarCheck,
    accent: "var(--feat-attendance)",
  },
  {
    code: "02",
    title: "Smart UPI Coach",
    tagline: "Daily Safe-to-Spend budget, savings goals, and redacted SMS expense tracking.",
    href: "/coach",
    cta: "Open UPI Coach",
    icon: Wallet,
    accent: "var(--feat-coach)",
  },
  {
    code: "03",
    title: "Campus Split",
    tagline: "Equal or itemized group bills with minimal-transfer settlements.",
    href: "/split",
    cta: "Open Splits",
    icon: Users,
    accent: "var(--feat-split)",
  },
  {
    code: "04",
    title: "AI Career Lab",
    tagline: "ATS keyword scoring, grounded bullet rewrites, and structured mock interviews.",
    href: "/career",
    cta: "Open Career Lab",
    icon: FileSearch,
    accent: "var(--feat-career)",
  },
  {
    code: "05",
    title: "Verified InternHub",
    tagline: "Skill-matched student internships with transparent scrutiny flags.",
    href: "/internhub",
    cta: "Browse InternHub",
    icon: Briefcase,
    accent: "var(--feat-internhub)",
  },
];

export default async function HomePage() {
  const data = await getHomeDashboard();
  const { profile, academic, money, split } = data;
  const overallPctLabel =
    academic.overallPercentage !== null ? `${academic.overallPercentage.toFixed(1)}%` : "0.0%";

  return (
    <div className="mx-auto max-w-5xl space-y-12 py-4 sm:py-8">
      {/* Spacious 2D Pixel Platform Introduction */}
      <section aria-label="Platform introduction" className="pixel-frame p-6 sm:p-10">
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="retro inline-flex items-center gap-1.5 border-2 border-[var(--border-strong)] bg-[var(--accent-bg)] px-2.5 py-1 text-[10px] font-bold text-[var(--accent-fg)]">
              <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
              CAMPUSLIFE 360
            </span>
            <DemoDataBadge />
            <PrototypeBadge label="Prototype · Local SQLite" />
          </div>

          <div className="space-y-3">
            <h1 className="retro text-2xl leading-snug font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              MONEY SMARTER.
              <br />
              ATTENDANCE CLEARER.
              <br />
              CAREERS STRONGER.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              An integrated student operating system for {profile.collegeName} ({profile.branch}).
              Manage classes, daily budgets, group splits, and internship prep in one cohesive
              pixel-arcade workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/attendance"
              className="pixel-btn interactive-press inline-flex min-h-11 items-center gap-2 bg-[var(--accent-bg)] px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[var(--accent-fg)]"
            >
              Start Exploring
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/settings"
              className="interactive-press inline-flex min-h-11 items-center gap-2 border-2 border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Profile &amp; Privacy
            </Link>
          </div>

          {/* Minimal Live Snapshot Strip */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t-2 border-[var(--border-subtle)] pt-5 text-xs text-[var(--text-secondary)]">
            <span>
              Player: <strong className="text-[var(--text-primary)]">{profile.name}</strong>
            </span>
            <span className="tabular-nums">
              Attendance:{" "}
              <strong style={{ color: "var(--feat-attendance)" }}>{overallPctLabel}</strong>
            </span>
            <span className="tabular-nums">
              Safe-to-Spend:{" "}
              <strong style={{ color: "var(--feat-coach)" }}>
                ₹{money.safeToSpendTodayInr.toLocaleString("en-IN")}/day
              </strong>
            </span>
            <span className="tabular-nums">
              Pending Splits:{" "}
              <strong style={{ color: "var(--feat-split)" }}>
                {split.pendingSettlementsCount}
              </strong>
            </span>
          </div>
        </div>
      </section>

      {/* 5 Platform Features — Each with its own Accent Color on Grayscale */}
      <section aria-label="Platform features" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="retro text-sm font-bold uppercase text-[var(--text-primary)] sm:text-base">
              FIVE CORE MODULES
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Each utility pairs the monochrome pixel frame with its own signature color.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.href}
                href={feat.href}
                className="micro-lift flex flex-col justify-between border-2 border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-[var(--shadow-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center border-2 bg-[var(--bg-base)]"
                      style={{ borderColor: feat.accent, color: feat.accent }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span
                      className="retro border-2 px-2 py-0.5 text-[9px] font-bold"
                      style={{ borderColor: feat.accent, color: feat.accent }}
                    >
                      MOD-{feat.code}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {feat.tagline}
                    </p>
                  </div>
                </div>

                <div
                  className="mt-5 inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider"
                  style={{ color: feat.accent }}
                >
                  <span>{feat.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
