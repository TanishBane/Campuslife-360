import { desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import { budgetProfiles, categoryLimits, categoryRules, expenses } from "@/db/schema.sqlite";
import { seedDemoData } from "@/db/seed";
import {
  computeSafeToSpend,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type SafeToSpendSummary,
} from "@/lib/domain/budget-nudges";

export interface CoachDashboardData {
  profile: {
    monthKey: string;
    monthlyAllowanceInr: number;
    fixedCostsInr: number;
    savingsGoalInr: number;
  };
  summary: SafeToSpendSummary;
  categoryBreakdown: Array<{ category: string; spentInr: number; limitInr: number }>;
  expenses: Array<{
    id: number;
    amountInr: number;
    merchant: string;
    category: string;
    source: string;
    occurredAt: string;
    redactedSummary: string;
    isDemo: boolean;
  }>;
  rules: Array<{ id: number; keyword: string; category: string; createdFromCorrection: boolean }>;
}

async function classifyMerchant(merchant: string, note: string): Promise<string> {
  const rules = await db.select().from(categoryRules);
  const haystack = `${merchant} ${note}`.toLowerCase();

  // User-corrected rules take highest priority
  const sorted = [...rules].sort(
    (a, b) => Number(b.createdFromCorrection) - Number(a.createdFromCorrection)
  );
  for (const r of sorted) {
    if (haystack.includes(r.keyword.toLowerCase())) {
      return r.category;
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
      if (EXPENSE_CATEGORIES.includes(json.category as ExpenseCategory)) {
        return json.category;
      }
    }
  } catch {
    // Graceful local fallback when ai-service is offline
  }

  return "other";
}

export async function getCoachDashboard(): Promise<CoachDashboardData> {
  await ensureDbReady();
  await seedDemoData(false);

  const [profile] = await db.select().from(budgetProfiles).orderBy(desc(budgetProfiles.id));
  const limitRows = await db.select().from(categoryLimits);
  const expenseRows = await db.select().from(expenses).orderBy(desc(expenses.id));
  const ruleRows = await db.select().from(categoryRules).orderBy(desc(categoryRules.id));

  const categoryTotals: Record<string, number> = {};
  for (const exp of expenseRows) {
    categoryTotals[exp.category] = (categoryTotals[exp.category] ?? 0) + exp.amountInr;
  }

  const limitsMap: Record<string, number> = {};
  for (const l of limitRows) {
    limitsMap[l.category] = l.monthlyLimitInr;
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

  const categoryBreakdown = EXPENSE_CATEGORIES.map((cat) => ({
    category: cat,
    spentInr: Math.round(categoryTotals[cat] ?? 0),
    limitInr: Math.round(limitsMap[cat] ?? 0),
  }));

  return {
    profile: {
      monthKey: profile?.monthKey ?? now.toISOString().slice(0, 7),
      monthlyAllowanceInr: profile?.monthlyAllowanceInr ?? 12000,
      fixedCostsInr: profile?.fixedCostsInr ?? 4500,
      savingsGoalInr: profile?.savingsGoalInr ?? 2500,
    },
    summary,
    categoryBreakdown,
    expenses: expenseRows,
    rules: ruleRows,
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
  const category =
    params.category && params.category !== "auto"
      ? params.category
      : await classifyMerchant(params.merchant, params.redactedSummary ?? "");

  await db.insert(expenses).values({
    amountInr: params.amountInr,
    merchant: params.merchant.trim(),
    category,
    source: params.source,
    occurredAt: new Date().toISOString(),
    redactedSummary: params.redactedSummary ?? "",
    isDemo: false,
  });
}

export async function correctExpenseCategory(
  expenseId: number,
  newCategory: ExpenseCategory
): Promise<void> {
  await ensureDbReady();
  const [exp] = await db.select().from(expenses).where(eq(expenses.id, expenseId));
  if (!exp) throw new Error("Expense not found");

  await db.update(expenses).set({ category: newCategory }).where(eq(expenses.id, expenseId));

  // Turn user correction into a deterministic rule
  const keyword = exp.merchant.trim().toLowerCase();
  if (keyword.length >= 2) {
    const existing = await db.select().from(categoryRules).where(eq(categoryRules.keyword, keyword));
    if (existing.length > 0) {
      await db
        .update(categoryRules)
        .set({ category: newCategory, createdFromCorrection: true })
        .where(eq(categoryRules.id, existing[0].id));
    } else {
      await db.insert(categoryRules).values({
        keyword,
        category: newCategory,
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
