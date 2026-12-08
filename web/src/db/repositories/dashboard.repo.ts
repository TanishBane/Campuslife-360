import { eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { getAttendanceDashboard, getAttendanceHistory } from "@/db/repositories/attendance.repo";
import { getCareerOverview } from "@/db/repositories/career.repo";
import { getCoachDashboard } from "@/db/repositories/coach.repo";
import { getInternHubListings, type VerificationState } from "@/db/repositories/internhub.repo";
import { getSplitGroups } from "@/db/repositories/split.repo";
import { studentSettings } from "@/db/schema.sqlite";
import { seedDemoData } from "@/db/seed";
import type { AttendanceStatusBand } from "@/lib/domain/attendance-math";

export interface DashboardData {
  profile: {
    name: string;
    fullName: string;
    collegeName: string;
    branch: string;
    semester: string;
  };
  academic: {
    todayWeekday: number;
    todayDate: string;
    todayClassesCount: number;
    todayClasses: Array<{
      slotId: number;
      subjectId: number;
      subjectCode: string;
      subjectName: string;
      startTime: string;
      endTime: string;
      room: string;
      reviewStatus: "suggested" | "present" | "absent" | "cancelled" | "upcoming";
    }>;
    currentLecture: {
      subjectCode: string;
      subjectName: string;
      startTime: string;
      endTime: string;
      room: string;
      state: "in_progress" | "upcoming" | "completed";
    } | null;
    nextLecture: {
      subjectCode: string;
      subjectName: string;
      startTime: string;
      endTime: string;
      room: string;
    } | null;
    overallPercentage: number | null;
    overallStatus: AttendanceStatusBand;
    threshold: number;
    pendingReviewCount: number;
    subjectsAtRisk: Array<{
      subjectId: number;
      code: string;
      name: string;
      percentage: number | null;
      status: AttendanceStatusBand;
      mustAttend: number | null;
      canMiss: number;
    }>;
    upcomingRisks: string[];
  };
  money: {
    monthKey: string;
    monthlyAllowanceInr: number;
    fixedCostsInr: number;
    savingsGoalInr: number;
    spentTotalInr: number;
    remainingMonthInr: number;
    safeToSpendTodayInr: number;
    remainingDays: number;
    topCategory: { category: string; label: string; spentInr: number } | null;
    trendNote: string;
    savingsGoalsCount: number;
    savingsProgressPct: number;
  };
  split: {
    groupCount: number;
    pendingSettlementsCount: number;
    youOweInr: number;
    owedToYouInr: number;
    recentGroups: Array<{
      id: number;
      name: string;
      kind: "outing" | "pg" | "fest";
      memberCount: number;
      pendingTransfersCount: number;
      userNetInr: number;
    }>;
  };
  career: {
    latestAtsScore: number | null;
    latestJdTitle: string | null;
    resumeReady: boolean;
    topRecommendations: Array<{
      id: number;
      title: string;
      company: string;
      location: string;
      workMode: string;
      stipendLabel: string;
      matchScore: number;
      matchReasons: string[];
      verificationState: VerificationState;
      verificationLabel: string;
    }>;
  };
  notifications: Array<{
    id: string;
    kind: "attendance_review" | "split_settlement" | "budget_nudge" | "attendance_risk";
    title: string;
    detail: string;
    href: string;
  }>;
}

export async function getHomeDashboard(): Promise<DashboardData> {
  await ensureDbReady();
  await seedDemoData(false);

  const [
    [settingsRow],
    attendance,
    history,
    coach,
    splitGroups,
    career,
    internHub,
  ] = await Promise.all([
    db.select().from(studentSettings).where(eq(studentSettings.id, 1)),
    getAttendanceDashboard(),
    getAttendanceHistory(),
    getCoachDashboard(),
    getSplitGroups(),
    getCareerOverview(),
    getInternHubListings(),
  ]);

  const fullName = settingsRow?.studentName ?? "Tanish Sharma (Demo)";
  const firstName = fullName.replace(/\s*\(demo\)\s*/i, "").trim().split(/\s+/)[0] || "Student";

  const now = new Date();
  now.setDate(now.getDate() + (settingsRow?.demoDayOffset ?? 0));
  const todayDate = now.toISOString().slice(0, 10);
  const rawDay = ((now.getDay() + 6) % 7) + 1;
  const todayWeekday = rawDay > 5 ? 1 : rawDay;
  const nowHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const todayEntryBySubject = new Map<
    number,
    "suggested" | "present" | "absent" | "cancelled"
  >();
  for (const h of history) {
    if (h.sessionDate === todayDate && !todayEntryBySubject.has(h.subjectId)) {
      todayEntryBySubject.set(h.subjectId, h.status);
    }
  }

  const todayClasses = attendance.todaySlots.map((sl) => ({
    slotId: sl.id,
    subjectId: sl.subjectId,
    subjectCode: sl.subjectCode,
    subjectName: sl.subjectName,
    startTime: sl.startTime,
    endTime: sl.endTime,
    room: sl.room,
    reviewStatus: todayEntryBySubject.get(sl.subjectId) ?? ("upcoming" as const),
  }));

  const inProgress = todayClasses.find((c) => c.startTime <= nowHHMM && c.endTime >= nowHHMM);
  const nextSlot = todayClasses.find((c) => c.startTime > nowHHMM) ?? null;

  const currentLecture = inProgress
    ? {
        subjectCode: inProgress.subjectCode,
        subjectName: inProgress.subjectName,
        startTime: inProgress.startTime,
        endTime: inProgress.endTime,
        room: inProgress.room,
        state: "in_progress" as const,
      }
    : nextSlot
      ? {
          subjectCode: nextSlot.subjectCode,
          subjectName: nextSlot.subjectName,
          startTime: nextSlot.startTime,
          endTime: nextSlot.endTime,
          room: nextSlot.room,
          state: "upcoming" as const,
        }
      : todayClasses[0]
        ? {
            subjectCode: todayClasses[0].subjectCode,
            subjectName: todayClasses[0].subjectName,
            startTime: todayClasses[0].startTime,
            endTime: todayClasses[0].endTime,
            room: todayClasses[0].room,
            state: "completed" as const,
          }
        : null;

  const nextLecture = nextSlot
    ? {
        subjectCode: nextSlot.subjectCode,
        subjectName: nextSlot.subjectName,
        startTime: nextSlot.startTime,
        endTime: nextSlot.endTime,
        room: nextSlot.room,
      }
    : null;

  const subjectsAtRisk = attendance.subjects
    .filter((s) => s.status === "danger" || s.status === "watch")
    .sort((a, b) => (a.percentage ?? 100) - (b.percentage ?? 100))
    .map((s) => ({
      subjectId: s.subjectId,
      code: s.code,
      name: s.name,
      percentage: s.percentage,
      status: s.status,
      mustAttend: s.mustAttend,
      canMiss: s.canMiss,
    }));

  const upcomingRisks = subjectsAtRisk.slice(0, 3).map((s) => {
    if (s.status === "danger" && s.mustAttend !== null) {
      return `${s.name} is at ${s.percentage?.toFixed(1)}% — attend ${s.mustAttend} straight class${s.mustAttend === 1 ? "" : "es"} to reach ${attendance.threshold}%.`;
    }
    return `${s.name} is near threshold (${s.percentage?.toFixed(1)}%) — ${s.canMiss} miss${s.canMiss === 1 ? "" : "es"} left before dropping below ${attendance.threshold}%.`;
  });

  // Money overview
  const topCat = [...coach.categoryBreakdown].sort((a, b) => b.spentInr - a.spentInr)[0];
  const totalSaved = coach.savingsGoals.reduce((acc, g) => acc + g.savedInr, 0);
  const totalTarget = coach.savingsGoals.reduce((acc, g) => acc + g.targetInr, 0);
  const savingsProgressPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
  const poolUsedPct =
    coach.summary.discretionaryPoolInr > 0
      ? Math.round((coach.summary.spentTotalInr / coach.summary.discretionaryPoolInr) * 100)
      : 0;

  // Split overview
  let pendingSettlementsCount = 0;
  let youOweInr = 0;
  let owedToYouInr = 0;
  const recentGroups = splitGroups.slice(0, 4).map((g) => {
    pendingSettlementsCount += g.transfers.length;
    const currentMember = g.members.find((m) => m.isCurrentUser) ?? g.members[0];
    const userBal = currentMember
      ? g.balances.find((b) => b.memberId === currentMember.id)?.netInr ?? 0
      : 0;
    if (userBal < -0.01) youOweInr += Math.abs(userBal);
    if (userBal > 0.01) owedToYouInr += userBal;
    return {
      id: g.id,
      name: g.name,
      kind: g.kind,
      memberCount: g.members.length,
      pendingTransfersCount: g.transfers.length,
      userNetInr: Math.round(userBal * 100) / 100,
    };
  });

  // Career overview
  const latestAnalysis = career.analyses[0] ?? null;
  const topRecommendations = internHub.listings
    .filter((l) => l.verificationState !== "flagged_for_review")
    .slice(0, 3)
    .map((l) => ({
      id: l.id,
      title: l.title,
      company: l.company,
      location: l.location,
      workMode: l.workMode,
      stipendLabel: l.stipendLabel,
      matchScore: l.matchScore,
      matchReasons: l.matchReasons,
      verificationState: l.verificationState,
      verificationLabel: l.verificationLabel,
    }));

  // Real notifications respecting notification preferences
  const notifications: DashboardData["notifications"] = [];
  if ((settingsRow?.notifyEodReview ?? true) && attendance.pendingReviews.length > 0) {
    notifications.push({
      id: "eod-reviews",
      kind: "attendance_review",
      title: `${attendance.pendingReviews.length} session${attendance.pendingReviews.length === 1 ? "" : "s"} awaiting review`,
      detail: "Confirm or mark absent in End-of-Day review before updating totals.",
      href: "/attendance",
    });
  }
  if ((settingsRow?.notifyAttendanceRisk ?? true) && subjectsAtRisk.some((s) => s.status === "danger")) {
    const dangerSub = subjectsAtRisk.find((s) => s.status === "danger")!;
    notifications.push({
      id: `risk-${dangerSub.subjectId}`,
      kind: "attendance_risk",
      title: `${dangerSub.code} below ${attendance.threshold}% threshold`,
      detail: `${dangerSub.name} is at ${dangerSub.percentage?.toFixed(1)}%.`,
      href: "/attendance",
    });
  }
  if ((settingsRow?.notifySplitReminders ?? true) && pendingSettlementsCount > 0) {
    notifications.push({
      id: "split-pending",
      kind: "split_settlement",
      title: `${pendingSettlementsCount} pending group settlement${pendingSettlementsCount === 1 ? "" : "s"}`,
      detail:
        youOweInr > 0
          ? `Your net due across groups is ₹${Math.round(youOweInr).toLocaleString("en-IN")}.`
          : `₹${Math.round(owedToYouInr).toLocaleString("en-IN")} owed to you across groups.`,
      href: "/split",
    });
  }
  if (settingsRow?.notifyBudgetNudges ?? true) {
    const warnNudge = coach.summary.nudges.find((n) => n.tone === "warn");
    if (warnNudge) {
      notifications.push({
        id: warnNudge.id,
        kind: "budget_nudge",
        title: "Spending alert",
        detail: warnNudge.message,
        href: "/coach",
      });
    }
  }

  return {
    profile: {
      name: firstName,
      fullName,
      collegeName: settingsRow?.collegeName ?? "NM College & SVKM Campus, Vile Parle, Mumbai",
      branch: settingsRow?.branch ?? "B.Sc. AI & Data Analytics",
      semester: settingsRow?.semester ?? "Semester VI (TY)",
    },
    academic: {
      todayWeekday,
      todayDate,
      todayClassesCount: todayClasses.length,
      todayClasses,
      currentLecture,
      nextLecture,
      overallPercentage: attendance.overall.percentage,
      overallStatus: attendance.overall.status,
      threshold: attendance.threshold,
      pendingReviewCount: attendance.pendingReviews.length,
      subjectsAtRisk,
      upcomingRisks,
    },
    money: {
      monthKey: coach.profile.monthKey,
      monthlyAllowanceInr: coach.profile.monthlyAllowanceInr,
      fixedCostsInr: coach.profile.fixedCostsInr,
      savingsGoalInr: coach.profile.savingsGoalInr,
      spentTotalInr: Math.round(coach.summary.spentTotalInr),
      remainingMonthInr: Math.round(coach.summary.remainingMonthInr),
      safeToSpendTodayInr: coach.summary.safeToSpendTodayInr,
      remainingDays: coach.summary.remainingDays,
      topCategory:
        topCat && topCat.spentInr > 0
          ? { category: topCat.category, label: topCat.label, spentInr: topCat.spentInr }
          : null,
      trendNote: `${poolUsedPct}% of monthly discretionary pool used (${coach.summary.remainingDays} days left)`,
      savingsGoalsCount: coach.savingsGoals.length,
      savingsProgressPct,
    },
    split: {
      groupCount: splitGroups.length,
      pendingSettlementsCount,
      youOweInr: Math.round(youOweInr * 100) / 100,
      owedToYouInr: Math.round(owedToYouInr * 100) / 100,
      recentGroups,
    },
    career: {
      latestAtsScore: latestAnalysis ? latestAnalysis.atsScore : null,
      latestJdTitle: latestAnalysis ? latestAnalysis.jdTitle : null,
      resumeReady: career.profile.resumeText.trim().length >= 30,
      topRecommendations,
    },
    notifications,
  };
}
