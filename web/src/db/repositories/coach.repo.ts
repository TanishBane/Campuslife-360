import { desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import {
  budgetProfiles,
  categoryLimits,
  categoryRules,
  expenses,
  savingsGoals,
} from "@/db/schema.sqlite";
import { seedDemoData } from "@/db/seed";
import { NotFoundError } from "@/lib/api-response";
import {
  COACH_CATEGORIES,
  COACH_CATEGORY_LABELS,
  computeSafeToSpend,
  normalizeCoachCategory,
  type CoachCategory,
  type ExpenseCategory,
  type SafeToSpendSummary,
} from "@/lib/domain/budget-nudges";
import { redactSmsSensitiveFields } from "@/lib/domain/sms-parser";

export interface SavingsGoalView {
  id: number;
  label: string;
  targetInr: number;
  savedInr: number;
  progressPct: number;
  targetDate: string;
  isDemo: boolean;
  createdAt: string;
}

export interface CoachInsight {
  id: string;
  tone: "positive" | "info" | "warn";
  title: string;
  detail: string;
}

export interface CoachDashboardData {
  profile: {
    monthKey: string;
    monthlyAllowanceInr: number;
    fixedCostsInr: number;
    savingsGoalInr: number;
  };
  categories: Array<{ id: CoachCategory; label: string }>;
  summary: SafeToSpendSummary;
  categoryBreakdown: Array<{ category: CoachCategory; label: string; spentInr: number; limitInr: number }>;
  expenses: Array<{
    id: number;
    amountInr: number;
    merchant: string;
    category: CoachCategory;
    source: string;
    occurredAt: string;
    redactedSummary: string;
    isDemo: boolean;
  }>;
  rules: Array<{ id: number; keyword: string; category: CoachCategory; createdFromCorrection: boolean }>;
  savingsGoals: SavingsGoalView[];
  insights: CoachInsight[];
}

async function classifyMerchant(merchant: string, note: string): Promise<CoachCategory> {
  const rules = await db.select().from(categoryRules);
  const haystack = `${merchant} ${note}`.toLowerCase();

  // User-corrected rules take highest priority
  const sorted = [...rules].sort(
    (a, b) => Number(b.createdFromCorrection) - Number(a.createdFromCorrection)
  );
  for (const r of sorted) {
    if (haystack.includes(r.keyword.toLowerCase())) {
      return normalizeCoachCategory(r.category);
    }
  }

  // Fallback to Python FastAPI /classify-expense when running
  const aiUrl = process.env.AI_SERVICE_URL ?? "http://127.0.0.1:8000";
  try {
    const res = await fetch(`${aiUrl}/classify-expense`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ merchant, note }),
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const json = (await res.json()) as { category: string };
      return normalizeCoachCategory(json.category);
    }
  } catch {
    // Graceful local fallback when ai-service is offline
  }

  return "personal";
}

export async function getCoachDashboard(): Promise<CoachDashboardData> {
  await ensureDbReady();
  await seedDemoData(false);

  const [profile] = await db.select().from(budgetProfiles).orderBy(desc(budgetProfiles.id));
  const limitRows = await db.select().from(categoryLimits);
  const expenseRows = await db.select().from(expenses).orderBy(desc(expenses.id));
  const ruleRows = await db.select().from(categoryRules).orderBy(desc(categoryRules.id));
  const goalRows = await db.select().from(savingsGoals).orderBy(desc(savingsGoals.id));

  const categoryTotals: Record<CoachCategory, number> = {
    food: 0,
    commute: 0,
    shopping: 0,
    entertainment: 0,
    education: 0,
    personal: 0,
  };
  for (const exp of expenseRows) {
    const cat = normalizeCoachCategory(exp.category);
    categoryTotals[cat] += exp.amountInr;
  }

  const limitsMap: Record<CoachCategory, number> = {
    food: 2600,
    commute: 1200,
    shopping: 900,
    entertainment: 1100,
    education: 700,
    personal: 600,
  };
  // Aggregate legacy limits cleanly if DB had pre-Round-2 rows
  const explicitSums: Partial<Record<CoachCategory, number>> = {};
  for (const l of limitRows) {
    const cat = normalizeCoachCategory(l.category);
    explicitSums[cat] = (explicitSums[cat] ?? 0) + l.monthlyLimitInr;
  }
  for (const cat of COACH_CATEGORIES) {
    if (explicitSums[cat] !== undefined) {
      limitsMap[cat] = explicitSums[cat]!;
    }
  }

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const remainingDays = Math.max(1, daysInMonth - now.getDate() + 1);
  const spentTotalInr = expenseRows.reduce((acc, e) => acc + e.amountInr, 0);

  const summary = computeSafeToSpend({
    monthlyAllowanceInr: profile?.monthlyAllowanceInr ?? 12000,
    fixedCostsInr: profile?.fixedCostsInr ?? 4500,
    savingsGoalInr: profile?.savingsGoalInr ?? 2500,
    spentTotalInr,
    categoryTotals,
    categoryLimits: limitsMap,
    remainingDaysInMonth: remainingDays,
  });

  const categoryBreakdown = COACH_CATEGORIES.map((cat) => ({
    category: cat,
    label: COACH_CATEGORY_LABELS[cat],
    spentInr: Math.round(categoryTotals[cat] ?? 0),
    limitInr: Math.round(limitsMap[cat] ?? 0),
  }));

  const normalizedExpenses = expenseRows.map((e) => ({
    id: e.id,
    amountInr: e.amountInr,
    merchant: e.merchant,
    category: normalizeCoachCategory(e.category),
    source: e.source,
    occurredAt: e.occurredAt,
    redactedSummary: e.redactedSummary,
    isDemo: e.isDemo,
  }));

  const normalizedRules = ruleRows.map((r) => ({
    id: r.id,
    keyword: r.keyword,
    category: normalizeCoachCategory(r.category),
    createdFromCorrection: r.createdFromCorrection,
  }));

  const savingsGoalsView: SavingsGoalView[] = goalRows.map((g) => ({
    id: g.id,
    label: g.label,
    targetInr: g.targetInr,
    savedInr: g.savedInr,
    progressPct: g.targetInr > 0 ? Math.min(100, Math.round((g.savedInr / g.targetInr) * 100)) : 0,
    targetDate: g.targetDate,
    isDemo: g.isDemo,
    createdAt: g.createdAt,
  }));

  const insights: CoachInsight[] = [];
  const topCat = [...categoryBreakdown].sort((a, b) => b.spentInr - a.spentInr)[0];
  if (topCat && topCat.spentInr > 0) {
    const sharePct = spentTotalInr > 0 ? Math.round((topCat.spentInr / spentTotalInr) * 100) : 0;
    insights.push({
      id: "top-category",
      tone: topCat.limitInr > 0 && topCat.spentInr >= topCat.limitInr * 0.8 ? "warn" : "info",
      title: `${topCat.label} is your largest spend (${sharePct}% of total)`,
      detail: `₹${topCat.spentInr.toLocaleString("en-IN")} spent out of ₹${topCat.limitInr.toLocaleString("en-IN")} category budget.`,
    });
  }
  if (summary.discretionaryPoolInr > 0) {
    insights.push({
      id: "daily-pace",
      tone: summary.safeToSpendTodayInr > 0 ? "positive" : "warn",
      title:
        summary.safeToSpendTodayInr > 0
          ? `Safe-to-Spend is ₹${summary.safeToSpendTodayInr.toLocaleString("en-IN")}/day`
          : "Monthly discretionary pool depleted",
      detail: `Calculated from ₹${Math.round(summary.discretionaryPoolInr).toLocaleString("en-IN")} discretionary pool (allowance minus fixed costs & savings) across ${summary.remainingDays} remaining days.`,
    });
  }
  if (savingsGoalsView.length > 0) {
    const totalSaved = savingsGoalsView.reduce((acc, g) => acc + g.savedInr, 0);
    const totalTarget = savingsGoalsView.reduce((acc, g) => acc + g.targetInr, 0);
    insights.push({
      id: "goals-progress",
      tone: "info",
      title: `Savings goals at ${totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0}% overall`,
      detail: `₹${Math.round(totalSaved).toLocaleString("en-IN")} saved toward ₹${Math.round(totalTarget).toLocaleString("en-IN")} across ${savingsGoalsView.length} active goal${savingsGoalsView.length > 1 ? "s" : ""}.`,
    });
  }

  return {
    profile: {
      monthKey: profile?.monthKey ?? now.toISOString().slice(0, 7),
      monthlyAllowanceInr: profile?.monthlyAllowanceInr ?? 12000,
      fixedCostsInr: profile?.fixedCostsInr ?? 4500,
      savingsGoalInr: profile?.savingsGoalInr ?? 2500,
    },
    categories: COACH_CATEGORIES.map((id) => ({ id, label: COACH_CATEGORY_LABELS[id] })),
    summary,
    categoryBreakdown,
    expenses: normalizedExpenses,
    rules: normalizedRules,
    savingsGoals: savingsGoalsView,
    insights,
  };
}

export async function addCoachExpense(params: {
  amountInr: number;
  merchant: string;
  category?: string;
  source: "manual" | "csv" | "sms";
  redactedSummary?: string;
}): Promise<void> {
  await ensureDbReady();
  const safeSummary = params.redactedSummary
    ? redactSmsSensitiveFields(params.redactedSummary)
    : "";
  const hasExplicitCategory =
    params.category && params.category.trim().toLowerCase() !== "auto";
  const category: CoachCategory = hasExplicitCategory
    ? normalizeCoachCategory(params.category!)
    : await classifyMerchant(params.merchant, safeSummary);

  await db.insert(expenses).values({
    amountInr: Math.round(params.amountInr * 100) / 100,
    merchant: params.merchant.trim(),
    category,
    source: params.source,
    occurredAt: new Date().toISOString(),
    redactedSummary: safeSummary,
    isDemo: false,
  });
}

export async function correctExpenseCategory(
  expenseId: number,
  newCategory: ExpenseCategory
): Promise<void> {
  await ensureDbReady();
  const [exp] = await db.select().from(expenses).where(eq(expenses.id, expenseId));
  if (!exp) throw new NotFoundError("Expense not found");

  const canonical = normalizeCoachCategory(newCategory);
  await db.update(expenses).set({ category: canonical }).where(eq(expenses.id, expenseId));

  // Turn user correction into a deterministic rule
  const keyword = exp.merchant.trim().toLowerCase();
  if (keyword.length >= 2) {
    const existing = await db.select().from(categoryRules).where(eq(categoryRules.keyword, keyword));
    if (existing.length > 0) {
      await db
        .update(categoryRules)
        .set({ category: canonical, createdFromCorrection: true })
        .where(eq(categoryRules.id, existing[0].id));
    } else {
      await db.insert(categoryRules).values({
        keyword,
        category: canonical,
        createdFromCorrection: true,
      });
    }
  }
}

export async function updateBudgetProfile(params: {
  monthlyAllowanceInr: number;
  fixedCostsInr: number;
  savingsGoalInr: number;
}): Promise<void> {
  await ensureDbReady();
  const [existing] = await db.select().from(budgetProfiles).orderBy(desc(budgetProfiles.id));
  if (existing) {
    await db
      .update(budgetProfiles)
      .set(params)
      .where(eq(budgetProfiles.id, existing.id));
  } else {
    await db.insert(budgetProfiles).values({
      monthKey: new Date().toISOString().slice(0, 7),
      ...params,
      isDemo: false,
    });
  }
}

export async function updateCategoryLimit(
  category: CoachCategory,
  monthlyLimitInr: number
): Promise<void> {
  await ensureDbReady();
  const existing = await db
    .select()
    .from(categoryLimits)
    .where(eq(categoryLimits.category, category));
  if (existing.length > 0) {
    await db
      .update(categoryLimits)
      .set({ monthlyLimitInr })
      .where(eq(categoryLimits.id, existing[0].id));
    return;
  }
  await db.insert(categoryLimits).values({ category, monthlyLimitInr });
}

export async function createSavingsGoal(params: {
  label: string;
  targetInr: number;
  savedInr?: number;
  targetDate?: string;
}): Promise<number> {
  await ensureDbReady();
  const [created] = await db
    .insert(savingsGoals)
    .values({
      label: params.label.trim(),
      targetInr: Math.round(params.targetInr * 100) / 100,
      savedInr: Math.round((params.savedInr ?? 0) * 100) / 100,
      targetDate: params.targetDate?.trim() ?? "",
      isDemo: false,
      createdAt: new Date().toISOString(),
    })
    .returning();
  return created.id;
}

export async function updateSavingsGoal(params: {
  goalId: number;
  label?: string;
  targetInr?: number;
  savedInr?: number;
  targetDate?: string;
}): Promise<void> {
  await ensureDbReady();
  const [existing] = await db
    .select()
    .from(savingsGoals)
    .where(eq(savingsGoals.id, params.goalId));
  if (!existing) throw new NotFoundError("Savings goal not found");

  await db
    .update(savingsGoals)
    .set({
      label: params.label !== undefined ? params.label.trim() : existing.label,
      targetInr:
        params.targetInr !== undefined ? Math.round(params.targetInr * 100) / 100 : existing.targetInr,
      savedInr:
        params.savedInr !== undefined ? Math.round(params.savedInr * 100) / 100 : existing.savedInr,
      targetDate: params.targetDate !== undefined ? params.targetDate.trim() : existing.targetDate,
    })
    .where(eq(savingsGoals.id, params.goalId));
}

export async function deleteSavingsGoal(goalId: number): Promise<void> {
  await ensureDbReady();
  const [existing] = await db.select().from(savingsGoals).where(eq(savingsGoals.id, goalId));
  if (!existing) throw new NotFoundError("Savings goal not found");
  await db.delete(savingsGoals).where(eq(savingsGoals.id, goalId));
}
