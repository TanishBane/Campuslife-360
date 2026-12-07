import { ArrowUpRight, Briefcase, CalendarCheck, ShieldCheck, Sparkles, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { DemoDataBadge, PrototypeBadge, StatusBadge } from "@/components/shared/Badges";
import { db, ensureDbReady } from "@/db";
import {
  attendanceEntries,
  budgetProfiles,
  expenses,
  internshipListings,
  splitGroups,
  subjects,
} from "@/db/schema.sqlite";
import { seedDemoData } from "@/db/seed";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureDbReady();
  await seedDemoData(false);

  const [subjectRows, pendingRows, budgetRows, expenseRows, groupRows, listingRows] =
    await Promise.all([
      db.select().from(subjects),
      db.select().from(attendanceEntries).where(eq(attendanceEntries.status, "suggested")),
      db.select().from(budgetProfiles),
      db.select().from(expenses),
      db.select().from(splitGroups),
      db.select().from(internshipListings),
    ]);

  const totalConducted = subjectRows.reduce((s, r) => s + r.initialConducted, 0);
  const totalAttended = subjectRows.reduce((s, r) => s + r.initialAttended, 0);
  const overallPct =
    totalConducted > 0 ? ((totalAttended / totalConducted) * 100).toFixed(1) : "0.0";

  const budget = budgetRows[0];
  const spentTotal = expenseRows.reduce((s, e) => s + e.amountInr, 0);
  const discretionaryPool = budget
    ? Math.max(0, budget.monthlyAllowanceInr - budget.fixedCostsInr - budget.savingsGoalInr)
    : 5000;
  const remainingMonth = Math.max(0, discretionaryPool - spentTotal);
  const safePerDay = Math.round(remainingMonth / 15);

  const flaggedCount = listingRows.filter((l) => JSON.parse(l.riskFlagsJson).length > 0).length;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <DemoDataBadge />
              <PrototypeBadge />
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Money smarter. Attendance clearer. Careers stronger.
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              NM College, Vile Parle • Everything here runs locally with clearly labeled demo data.
            </p>
          </div>
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--bg-muted)]"
          >
            <ShieldCheck className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
            Privacy Center
          </Link>
        </div>
      </section>

      {/* Bento Grid */}
      <section aria-label="Five Pillars Overview" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* 1. Smart Attendance (Flagship) */}
        <Link
          href="/attendance"
          className="glass-card group flex flex-col justify-between rounded-3xl p-6 transition hover:border-[var(--accent-bg)] md:col-span-2 xl:col-span-2"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
                <CalendarCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold">Smart Attendance</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Flagship • Deterministic counts + leave simulator
                </p>
              </div>
            </div>
            <ArrowUpRight
              className="h-5 w-5 text-[var(--text-secondary)] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-[var(--bg-muted)]/60 p-4">
              <div className="text-xs text-[var(--text-secondary)]">Overall Attendance</div>
              <div className="mt-1 font-display text-3xl font-bold tabular-nums">{overallPct}%</div>
              <div className="mt-2">
                <StatusBadge
                  status={Number(overallPct) >= 80 ? "safe" : Number(overallPct) >= 75 ? "watch" : "danger"}
                  label={Number(overallPct) >= 75 ? "Above 75%" : "Below 75%"}
                />
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-muted)]/60 p-4">
              <div className="text-xs text-[var(--text-secondary)]">Tracked Subjects</div>
              <div className="mt-1 font-display text-3xl font-bold tabular-nums">
                {subjectRows.length}
              </div>
              <div className="mt-2 text-xs text-[var(--text-secondary)]">
                {totalAttended}/{totalConducted} sessions
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-muted)]/60 p-4">
              <div className="text-xs text-[var(--text-secondary)]">Pending EOD Review</div>
              <div className="mt-1 font-display text-3xl font-bold tabular-nums">
                {pendingRows.length}
              </div>
              <div className="mt-2 text-xs text-[var(--text-secondary)]">
                Tap to confirm or correct
              </div>
            </div>
          </div>
        </Link>

        {/* 2. Campus Split */}
        <Link
          href="/split"
          className="glass-card group flex flex-col justify-between rounded-3xl p-6 transition hover:border-[var(--accent-bg)]"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold">Campus Split</h2>
                <p className="text-xs text-[var(--text-secondary)]">Group bills &amp; UPI links</p>
              </div>
            </div>
            <ArrowUpRight className="h-5 w-5 text-[var(--text-secondary)]" aria-hidden="true" />
          </div>
          <div className="mt-6">
            <div className="font-display text-3xl font-bold tabular-nums">{groupRows.length}</div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Active campus groups (outing, PG, fest ledger) with minimal-transfer settle-up.
            </p>
          </div>
        </Link>

        {/* 3. Smart UPI Coach */}
        <Link
          href="/coach"
          className="glass-card group flex flex-col justify-between rounded-3xl p-6 transition hover:border-[var(--accent-bg)]"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold">Smart UPI Coach</h2>
                <p className="text-xs text-[var(--text-secondary)]">Manual / CSV / SMS paste</p>
              </div>
            </div>
            <ArrowUpRight className="h-5 w-5 text-[var(--text-secondary)]" aria-hidden="true" />
          </div>
          <div className="mt-6">
            <div className="text-xs text-[var(--text-secondary)]">Safe-to-Spend Today</div>
            <div className="mt-1 font-display text-3xl font-bold tabular-nums">
              ₹{safePerDay.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              ₹{spentTotal.toLocaleString("en-IN")} logged this month • No automatic bank access
            </p>
          </div>
        </Link>

        {/* 4. AI Career Lab */}
        <Link
          href="/career"
          className="glass-card group flex flex-col justify-between rounded-3xl p-6 transition hover:border-[var(--accent-bg)]"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold">AI Career Lab</h2>
                <p className="text-xs text-[var(--text-secondary)]">ATS scorer &amp; mock interview</p>
              </div>
            </div>
            <ArrowUpRight className="h-5 w-5 text-[var(--text-secondary)]" aria-hidden="true" />
          </div>
          <div className="mt-6">
            <div className="font-display text-xl font-bold">Resume + 5-Q Rubric</div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              TF-IDF/keyword gap check + Gemini bullet rewriter (no fabricated metrics).
            </p>
          </div>
        </Link>

        {/* 5. Verified InternHub */}
        <Link
          href="/internhub"
          className="glass-card group flex flex-col justify-between rounded-3xl p-6 transition hover:border-[var(--accent-bg)]"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold">Verified InternHub</h2>
                <p className="text-xs text-[var(--text-secondary)]">Zero-fee policy &amp; risk flags</p>
              </div>
            </div>
            <ArrowUpRight className="h-5 w-5 text-[var(--text-secondary)]" aria-hidden="true" />
          </div>
          <div className="mt-6">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold tabular-nums">
                {listingRows.length}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">demo listings</span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {flaggedCount} listings flagged for scrutiny • No automated check guarantees safety
            </p>
          </div>
        </Link>
      </section>
    </div>
  );
}
