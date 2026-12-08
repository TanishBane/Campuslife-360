import { Briefcase, CalendarCheck, FileSearch, ShieldCheck, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { PrototypeBadge, StatusBadge } from "@/components/shared/Badges";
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
    <div className="space-y-8">
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <PrototypeBadge />
            <h1 className="mt-4 max-w-3xl font-display text-2xl font-medium leading-tight sm:text-3xl">
              Attendance, spending and career plans for NM College students
            </h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              NM College · Vile Parle
            </p>
          </div>
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-sm font-medium transition-colors duration-150 hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
          >
            <ShieldCheck
              className="h-4 w-4 text-[var(--text-secondary)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            Privacy Center
          </Link>
        </div>
      </section>

      <section aria-label="Five Pillars Overview" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Link
          href="/attendance"
          className="glass-card flex flex-col justify-between rounded-2xl p-6 transition-colors duration-150 hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] md:col-span-2 xl:col-span-2"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center text-[var(--text-secondary)]">
              <CalendarCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-medium">Smart Attendance</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Attendance totals and leave impact
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-6 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-3">
            <div>
              <div className="text-xs text-[var(--text-secondary)]">Overall attendance</div>
              <div className="mt-1 font-display text-3xl font-medium tabular-nums">{overallPct}%</div>
              <div
                className="relative mt-3 h-1.5 rounded-full bg-[var(--bg-muted)]"
                role="meter"
                aria-label="Overall attendance"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Number(overallPct)}
                aria-valuetext={`${overallPct}% attendance; the threshold is 75%`}
              >
                <div
                  className="h-full rounded-full bg-[var(--accent-bg)]"
                  style={{ width: `${Math.min(Number(overallPct), 100)}%` }}
                />
                <span
                  aria-hidden="true"
                  className="absolute -top-1 left-3/4 h-3.5 w-px bg-[var(--text-secondary)]"
                />
              </div>
              <div className="mt-2">
                <StatusBadge
                  status={Number(overallPct) >= 80 ? "safe" : Number(overallPct) >= 75 ? "watch" : "danger"}
                  label={Number(overallPct) >= 75 ? "Above 75%" : "Below 75%"}
                />
              </div>
            </div>
            <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-4">
              <div className="text-xs text-[var(--text-secondary)]">Tracked subjects</div>
              <div className="mt-1 font-display text-3xl font-medium tabular-nums">
                {subjectRows.length}
              </div>
              <div className="mt-2 text-xs text-[var(--text-secondary)]">
                {totalAttended} of {totalConducted} sessions
              </div>
            </div>
            <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-4">
              <div className="text-xs text-[var(--text-secondary)]">Pending review</div>
              <div className="mt-1 font-display text-3xl font-medium tabular-nums">
                {pendingRows.length}
              </div>
              <div className="mt-2 text-xs text-[var(--text-secondary)]">
                Suggested sessions to review
              </div>
            </div>
          </div>
        </Link>

        <Link
          href="/split"
          className="glass-card flex flex-col justify-between rounded-2xl p-6 transition-colors duration-150 hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center text-[var(--text-secondary)]">
              <Users className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-medium">Campus Split</h2>
              <p className="text-xs text-[var(--text-secondary)]">Group bills &amp; UPI links</p>
            </div>
          </div>
          <div className="mt-6">
            <div className="font-display text-3xl font-medium tabular-nums">{groupRows.length}</div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Active groups for outings, PG and festival bills · Minimal-transfer settlement
            </p>
          </div>
        </Link>

        <Link
          href="/coach"
          className="glass-card flex flex-col justify-between rounded-2xl p-6 transition-colors duration-150 hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center text-[var(--text-secondary)]">
              <Wallet className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-medium">Smart UPI Coach</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Manual entry, CSV import or SMS paste
              </p>
            </div>
          </div>
          <div className="mt-6">
            <div className="text-xs text-[var(--text-secondary)]">Safe to spend today</div>
            <div className="mt-1 font-display text-3xl font-medium tabular-nums text-[var(--accent-bg)]">
              ₹{safePerDay.toLocaleString("en-IN")}
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              ₹{spentTotal.toLocaleString("en-IN")} logged this month · No automatic bank access
            </p>
          </div>
        </Link>

        <Link
          href="/career"
          className="glass-card flex flex-col justify-between rounded-2xl p-6 transition-colors duration-150 hover:bg-[var(--bg-muted)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center text-[var(--text-secondary)]">
              <FileSearch className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-medium">AI Career Lab</h2>
              <p className="text-xs text-[var(--text-secondary)]">Resume tools and interview practice</p>
            </div>
          </div>
          <div className="mt-6">
            <div className="font-display text-lg font-medium">Keyword gap review</div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Source-grounded bullet rewrites · Five-question practice
            </p>
          </div>
        </Link>

        <Link
          href="/internhub"
          className="glass-card flex flex-col justify-between rounded-2xl p-6 transition-colors duration-150 hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center text-[var(--text-secondary)]">
              <Briefcase className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-medium">Verified InternHub</h2>
              <p className="text-xs text-[var(--text-secondary)]">Zero-fee policy &amp; risk flags</p>
            </div>
          </div>
          <div className="mt-6">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-3xl font-medium tabular-nums">
                {listingRows.length}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">demo listings</span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {flaggedCount} flagged for scrutiny · Automated checks cannot guarantee safety
            </p>
          </div>
        </Link>
      </section>
    </div>
  );
}
