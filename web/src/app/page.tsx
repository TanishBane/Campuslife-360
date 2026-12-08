import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  Clock,
  FileSearch,
  Plus,
  Receipt,
  SlidersHorizontal,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  DemoDataBadge,
  PrototypeBadge,
  StatusPill,
} from "@/components/shared";
import { getHomeDashboard } from "@/db/repositories/dashboard.repo";

export const dynamic = "force-dynamic";

const WEEKDAY_LABELS: Record<number, string> = {
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const data = await getHomeDashboard();
  const { profile, academic, money, split, career } = data;

  const overallPctNum = academic.overallPercentage ?? 0;
  const overallPctLabel =
    academic.overallPercentage !== null ? academic.overallPercentage.toFixed(1) : "0.0";

  const attendancePillStatus =
    academic.overallStatus === "safe"
      ? "safe"
      : academic.overallStatus === "watch"
        ? "watch"
        : "danger";
  const attendancePillLabel =
    academic.overallStatus === "safe"
      ? `Safe · Above ${academic.threshold}%`
      : academic.overallStatus === "watch"
        ? `Watch · Near ${academic.threshold}%`
        : `Below ${academic.threshold}%`;

  const discretionaryPool = Math.max(
    0,
    money.monthlyAllowanceInr - money.fixedCostsInr - money.savingsGoalInr
  );
  const spendPct =
    discretionaryPool > 0
      ? Math.min(100, Math.round((money.spentTotalInr / discretionaryPool) * 100))
      : 0;

  const activeLecture = academic.currentLecture ?? academic.nextLecture;
  const activeLectureLabel = academic.currentLecture
    ? academic.currentLecture.state === "in_progress"
      ? "In session now"
      : academic.currentLecture.state === "upcoming"
        ? "Next lecture"
        : "Latest lecture"
    : "Next lecture";

  return (
    <div className="space-y-8">
      {/* Restrained Editorial Greeting */}
      <header className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {getGreeting()}, {profile.name}.
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Here&apos;s your campus overview for {WEEKDAY_LABELS[academic.todayWeekday] ?? "today"} ·{" "}
            {profile.branch} · {profile.semester}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DemoDataBadge />
          <PrototypeBadge label="Prototype · Local SQLite" />
        </div>
      </header>

      {/* F. Quick Actions Bar */}
      <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2">
        <Link
          href="/attendance"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
        >
          <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Review attendance
        </Link>
        <Link
          href="/coach"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)]"
        >
          <Plus className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
          Add expense
        </Link>
        <Link
          href="/split"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)]"
        >
          <Receipt className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
          Split a bill
        </Link>
        <Link
          href="/career"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)]"
        >
          <FileSearch className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
          Analyse resume
        </Link>
        <Link
          href="/internhub"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)]"
        >
          <Briefcase className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
          Explore internships
        </Link>
      </section>

      {/* Row 1: A. Today's Academic Overview (7 cols) + B. Attendance Snapshot (5 cols) */}
      <section
        aria-label="Academic and attendance overview"
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        {/* A. Today's Academic Overview */}
        <Card className="flex flex-col justify-between lg:col-span-7">
          <CardHeader>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                  {WEEKDAY_LABELS[academic.todayWeekday] ?? "Today"} · {academic.todayClassesCount}{" "}
                  classes
                </span>
              </div>
              <CardTitle className="mt-1">Today&apos;s Academic Overview</CardTitle>
            </div>
            <Link
              href="/attendance/timetable"
              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[var(--accent-bg)] transition-colors hover:bg-[var(--bg-muted)]"
            >
              Timetable
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>

          <CardContent className="space-y-4">
            {activeLecture ? (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/55 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                    {activeLectureLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {activeLecture.startTime} – {activeLecture.endTime}
                    {activeLecture.room ? ` · ${activeLecture.room}` : ""}
                  </span>
                </div>
                <div className="mt-1.5 font-display text-base font-semibold text-[var(--text-primary)]">
                  {activeLecture.subjectName}
                  {activeLecture.subjectCode ? (
                    <span className="ml-2 text-xs font-normal text-[var(--text-secondary)]">
                      {activeLecture.subjectCode}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[var(--border-subtle)] p-4 text-xs text-[var(--text-secondary)]">
                No timetable slots configured for today. Add lectures in the weekly timetable.
              </div>
            )}

            {academic.todayClasses.length > 0 && (
              <ul className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)]">
                {academic.todayClasses.slice(0, 4).map((cls) => (
                  <li
                    key={cls.slotId}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-24 shrink-0 font-medium tabular-nums text-[var(--text-secondary)]">
                        {cls.startTime}–{cls.endTime}
                      </span>
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {cls.subjectName}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {cls.room && (
                        <span className="hidden text-[11px] text-[var(--text-tertiary)] sm:inline">
                          {cls.room}
                        </span>
                      )}
                      <StatusPill
                        status={
                          cls.reviewStatus === "present"
                            ? "safe"
                            : cls.reviewStatus === "absent"
                              ? "danger"
                              : cls.reviewStatus === "suggested"
                                ? "watch"
                                : "neutral"
                        }
                        label={
                          cls.reviewStatus === "present"
                            ? "Present"
                            : cls.reviewStatus === "absent"
                              ? "Absent"
                              : cls.reviewStatus === "suggested"
                                ? "Needs review"
                                : cls.reviewStatus === "cancelled"
                                  ? "Cancelled"
                                  : "Upcoming"
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>

          <CardFooter className="text-xs">
            <span className="text-[var(--text-secondary)]">
              {academic.pendingReviewCount > 0 ? (
                <>
                  <strong className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {academic.pendingReviewCount}
                  </strong>{" "}
                  suggested {academic.pendingReviewCount === 1 ? "session" : "sessions"} awaiting
                  end-of-day review
                </>
              ) : (
                "All suggested sessions reviewed for today"
              )}
            </span>
            <Link
              href="/attendance"
              className="font-medium text-[var(--accent-bg)] hover:underline"
            >
              Review queue
            </Link>
          </CardFooter>
        </Card>

        {/* B. Attendance Snapshot */}
        <Card className="flex flex-col justify-between lg:col-span-5">
          <CardHeader>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                Attendance Snapshot
              </span>
              <div className="mt-1.5 flex items-baseline gap-3">
                <span className="font-display text-3xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
                  {overallPctLabel}%
                </span>
                <StatusPill status={attendancePillStatus} label={attendancePillLabel} />
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div>
              <div
                className="relative h-2 overflow-visible rounded-full bg-[var(--bg-muted)]"
                role="meter"
                aria-label="Overall attendance percentage"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(overallPctNum * 10) / 10}
                aria-valuetext={`${overallPctLabel}% overall attendance; target is ${academic.threshold}%`}
              >
                <div
                  className="h-full rounded-full bg-[var(--accent-bg)] transition-all duration-300"
                  style={{ width: `${Math.min(overallPctNum, 100)}%` }}
                />
                <span
                  aria-hidden="true"
                  title={`${academic.threshold}% target`}
                  className="absolute -top-1 h-4 w-0.5 bg-[var(--text-primary)]/60"
                  style={{ left: `${Math.min(Math.max(academic.threshold, 0), 100)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs tabular-nums text-[var(--text-secondary)]">
                <span>Threshold {academic.threshold}%</span>
                <span>{academic.subjectsAtRisk.length} subject alerts</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                Subjects needing attention
              </div>
              {academic.subjectsAtRisk.length === 0 ? (
                <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 px-3 py-2.5 text-xs text-[var(--text-secondary)]">
                  Every tracked subject is comfortably above {academic.threshold}%.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {academic.subjectsAtRisk.slice(0, 3).map((sub) => (
                    <li
                      key={sub.subjectId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {sub.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="tabular-nums text-[var(--text-secondary)]">
                          {sub.percentage !== null ? `${sub.percentage.toFixed(1)}%` : "—"}
                        </span>
                        <StatusPill
                          status={sub.status === "danger" ? "danger" : "watch"}
                          label={
                            sub.status === "danger" && sub.mustAttend
                              ? `Need ${sub.mustAttend}`
                              : `Margin ${sub.canMiss}`
                          }
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {academic.upcomingRisks.length > 0 && (
                <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {academic.upcomingRisks[0]}
                </p>
              )}
            </div>
          </CardContent>

          <CardFooter className="text-xs">
            <span className="text-[var(--text-secondary)]">
              Preview planned misses before skipping
            </span>
            <Link
              href="/attendance#leave-simulator"
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-bg)] hover:underline"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Leave simulator
            </Link>
          </CardFooter>
        </Card>
      </section>

      {/* Row 2: C. Money Overview (6 cols) + D. Campus Split Overview (6 cols) */}
      <section
        aria-label="Personal finance and shared expenses"
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        {/* C. Money Overview */}
        <Card className="flex flex-col justify-between lg:col-span-6">
          <CardHeader>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                Smart UPI Coach
              </span>
              <CardTitle className="mt-1">Safe-to-Spend &amp; Monthly Pool</CardTitle>
            </div>
            <Link
              href="/coach"
              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[var(--accent-bg)] transition-colors hover:bg-[var(--bg-muted)]"
            >
              Open coach
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <div className="text-xs text-[var(--text-secondary)]">Safe to spend today</div>
                <div className="mt-0.5 font-display text-3xl font-semibold tracking-tight tabular-nums text-[var(--accent-bg)]">
                  ₹{money.safeToSpendTodayInr.toLocaleString("en-IN")}
                  <span className="ml-1 text-sm font-normal text-[var(--text-secondary)]">
                    / day
                  </span>
                </div>
              </div>
              <div className="text-right text-xs tabular-nums">
                <div className="font-medium text-[var(--text-primary)]">
                  ₹{money.remainingMonthInr.toLocaleString("en-IN")} left
                </div>
                <div className="text-[var(--text-secondary)]">
                  across {money.remainingDays} days remaining
                </div>
              </div>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-muted)]">
              <div
                className="h-full rounded-full bg-[var(--accent-bg)]"
                style={{ width: `${spendPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/45 p-3 text-xs tabular-nums">
              <div>
                <div className="text-[var(--text-tertiary)]">Allowance</div>
                <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  ₹{money.monthlyAllowanceInr.toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-[var(--text-tertiary)]">Fixed + Goal</div>
                <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  ₹{(money.fixedCostsInr + money.savingsGoalInr).toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-[var(--text-tertiary)]">Spent</div>
                <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  ₹{money.spentTotalInr.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {money.trendNote}
              {money.savingsGoalsCount > 0 && (
                <>
                  {" "}
                  · Savings goals:{" "}
                  <strong className="font-medium tabular-nums text-[var(--text-primary)]">
                    {money.savingsProgressPct}%
                  </strong>{" "}
                  funded
                </>
              )}
            </p>
          </CardContent>

          <CardFooter className="text-xs">
            <span className="text-[var(--text-secondary)]">
              Top category:{" "}
              <strong className="font-medium text-[var(--text-primary)]">
                {money.topCategory
                  ? `${money.topCategory.label} (₹${money.topCategory.spentInr.toLocaleString("en-IN")})`
                  : "None logged yet"}
              </strong>
            </span>
            <Link
              href="/coach"
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-bg)] hover:underline"
            >
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              Add expense
            </Link>
          </CardFooter>
        </Card>

        {/* D. Campus Split Overview */}
        <Card className="flex flex-col justify-between lg:col-span-6">
          <CardHeader>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                Campus Split
              </span>
              <CardTitle className="mt-1">Group Balances &amp; Settlements</CardTitle>
            </div>
            <Link
              href="/split"
              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[var(--accent-bg)] transition-colors hover:bg-[var(--bg-muted)]"
            >
              View splits
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/45 p-3">
                <div className="text-[11px] text-[var(--text-secondary)]">Pending</div>
                <div className="mt-0.5 font-display text-xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {split.pendingSettlementsCount}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/45 p-3">
                <div className="text-[11px] text-[var(--text-secondary)]">Owed to you</div>
                <div className="mt-0.5 font-display text-xl font-semibold tabular-nums text-emerald-700 dark:text-[#34d399]">
                  ₹{Math.round(split.owedToYouInr).toLocaleString("en-IN")}
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/45 p-3">
                <div className="text-[11px] text-[var(--text-secondary)]">You owe</div>
                <div className="mt-0.5 font-display text-xl font-semibold tabular-nums text-amber-700 dark:text-[#fbbf24]">
                  ₹{Math.round(split.youOweInr).toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            {split.recentGroups.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[var(--border-subtle)] p-4 text-xs text-[var(--text-secondary)]">
                No active split groups yet. Create a group for canteen, PG, or fest bills.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)]">
                {split.recentGroups.slice(0, 3).map((grp) => (
                  <li
                    key={grp.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[var(--text-primary)]">
                        {grp.name}
                      </div>
                      <div className="text-[11px] text-[var(--text-tertiary)]">
                        {grp.memberCount} members ·{" "}
                        {grp.pendingTransfersCount === 0
                          ? "Settled"
                          : `${grp.pendingTransfersCount} transfer${grp.pendingTransfersCount > 1 ? "s" : ""} pending`}
                      </div>
                    </div>
                    <span
                      className={
                        grp.userNetInr > 0
                          ? "shrink-0 font-semibold tabular-nums text-emerald-700 dark:text-[#34d399]"
                          : grp.userNetInr < 0
                            ? "shrink-0 font-semibold tabular-nums text-amber-700 dark:text-[#fbbf24]"
                            : "shrink-0 tabular-nums text-[var(--text-secondary)]"
                      }
                    >
                      {grp.userNetInr > 0
                        ? `+₹${Math.round(grp.userNetInr).toLocaleString("en-IN")}`
                        : grp.userNetInr < 0
                          ? `-₹${Math.round(Math.abs(grp.userNetInr)).toLocaleString("en-IN")}`
                          : "Settled"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>

          <CardFooter className="text-xs">
            <span className="text-[var(--text-secondary)]">
              {split.groupCount} active groups · Minimal-transfer calculation
            </span>
            <Link
              href="/split"
              className="inline-flex items-center gap-1 font-medium text-[var(--accent-bg)] hover:underline"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Create split
            </Link>
          </CardFooter>
        </Card>
      </section>

      {/* Row 3: E. Career & InternHub Overview */}
      <section aria-label="Career readiness and internships">
        <Card>
          <CardHeader className="flex-col sm:flex-row sm:items-center">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                Career &amp; InternHub
              </span>
              <CardTitle className="mt-1">Resume Readiness &amp; Matched Internships</CardTitle>
              <CardDescription>
                Recommended roles ranked by your profile skills with transparent verification states.
              </CardDescription>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link
                href="/career"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                AI Career Lab
              </Link>
              <Link
                href="/internhub"
                className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[var(--accent-bg)] transition-colors hover:bg-[var(--bg-muted)]"
              >
                Browse InternHub
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </CardHeader>

          <CardContent className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Resume Readiness Summary */}
            <div className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)]/45 p-4 lg:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Latest ATS Readiness
                  </span>
                  <StatusPill
                    status={
                      career.latestAtsScore === null
                        ? "neutral"
                        : career.latestAtsScore >= 75
                          ? "safe"
                          : "watch"
                    }
                    label={
                      career.latestAtsScore === null
                        ? "Not run"
                        : career.latestAtsScore >= 75
                          ? "Strong match"
                          : "Needs polish"
                    }
                  />
                </div>
                <div className="mt-2 font-display text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {career.latestAtsScore !== null ? `${career.latestAtsScore}/100` : "—"}
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {career.latestJdTitle
                    ? `Evaluated against: ${career.latestJdTitle}`
                    : "Upload a PDF/DOCX resume and job description to benchmark keywords."}
                </p>
              </div>
              <div className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <Link
                  href="/career"
                  className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-bg)] hover:underline"
                >
                  <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                  Run ATS check or mock interview
                </Link>
              </div>
            </div>

            {/* Top 3 Recommended Internships with Explainable Matching */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-8">
              {career.topRecommendations.map((item) => {
                const pillStatus =
                  item.verificationState === "flagged_for_review"
                    ? "danger"
                    : item.verificationState === "additional_verified"
                      ? "safe"
                      : item.verificationState === "basic_checked"
                        ? "info"
                        : "neutral";
                return (
                  <Link
                    key={item.id}
                    href={`/internhub/${item.id}`}
                    className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="truncate text-xs font-medium text-[var(--text-secondary)]">
                          {item.company}
                        </span>
                        <StatusPill status={pillStatus} label={item.verificationLabel} />
                      </div>
                      <h4 className="mt-1.5 font-display text-sm font-semibold leading-snug text-[var(--text-primary)]">
                        {item.title}
                      </h4>
                      <div className="mt-1 text-xs tabular-nums text-[var(--text-secondary)]">
                        {item.stipendLabel} · {item.workMode}
                      </div>
                    </div>

                    <div className="mt-3 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                      {item.matchReasons[0] ?? "Demo listing · Inspect role details"}
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
