export const COACH_CATEGORIES = [
  "food",
  "commute",
  "shopping",
  "entertainment",
  "education",
  "personal",
] as const;

export type CoachCategory = (typeof COACH_CATEGORIES)[number];

export const COACH_CATEGORY_LABELS: Record<CoachCategory, string> = {
  food: "Food",
  commute: "Commute",
  shopping: "Shopping",
  entertainment: "Entertainment",
  education: "Education",
  personal: "Personal",
};

export type ExpenseCategory =
  | CoachCategory
  | "canteen"
  | "commute"
  | "cafe"
  | "subscriptions"
  | "stationery"
  | "fest"
  | "other";

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  ...COACH_CATEGORIES,
  "canteen",
  "cafe",
  "subscriptions",
  "stationery",
  "fest",
  "other",
];

const LEGACY_TO_CANONICAL: Record<string, CoachCategory> = {
  food: "food",
  canteen: "food",
  cafe: "food",
  commute: "commute",
  shopping: "shopping",
  entertainment: "entertainment",
  subscriptions: "entertainment",
  fest: "entertainment",
  education: "education",
  stationery: "education",
  personal: "personal",
  other: "personal",
};

export function normalizeCoachCategory(raw: string): CoachCategory {
  const key = raw.trim().toLowerCase();
  return LEGACY_TO_CANONICAL[key] ?? "personal";
}

export interface BudgetNudge {
  id: string;
  tone: "info" | "warn" | "positive";
  message: string;
}

export interface SafeToSpendSummary {
  discretionaryPoolInr: number;
  spentTotalInr: number;
  remainingMonthInr: number;
  remainingDays: number;
  safeToSpendTodayInr: number;
  nudges: BudgetNudge[];
}

export function computeSafeToSpend(params: {
  monthlyAllowanceInr: number;
  fixedCostsInr: number;
  savingsGoalInr: number;
  spentTotalInr: number;
  categoryTotals: Record<string, number>;
  categoryLimits: Record<string, number>;
  remainingDaysInMonth: number;
}): SafeToSpendSummary {
  const safeAllowance = Number.isFinite(params.monthlyAllowanceInr)
    ? Math.max(0, params.monthlyAllowanceInr)
    : 0;
  const safeFixed = Number.isFinite(params.fixedCostsInr) ? Math.max(0, params.fixedCostsInr) : 0;
  const safeSavings = Number.isFinite(params.savingsGoalInr) ? Math.max(0, params.savingsGoalInr) : 0;
  const safeSpent = Number.isFinite(params.spentTotalInr) ? Math.max(0, params.spentTotalInr) : 0;

  const discretionaryPoolInr = Math.max(0, safeAllowance - safeFixed - safeSavings);
  const remainingMonthInr = Math.max(0, discretionaryPoolInr - safeSpent);
  const remainingDays = Math.max(
    1,
    Number.isFinite(params.remainingDaysInMonth) ? Math.floor(params.remainingDaysInMonth) : 1
  );
  const safeToSpendTodayInr = Math.round(remainingMonthInr / remainingDays);

  const nudges: BudgetNudge[] = [];

  for (const [cat, limit] of Object.entries(params.categoryLimits)) {
    if (limit <= 0) continue;
    const spent = params.categoryTotals[cat] ?? 0;
    const ratio = spent / limit;
    if (ratio >= 1) {
      nudges.push({
        id: `limit-over-${cat}`,
        tone: "warn",
        message: `${cat.charAt(0).toUpperCase() + cat.slice(1)} spend (₹${Math.round(spent)}) crossed your ₹${Math.round(limit)} limit — consider shifting small treats to next week.`,
      });
    } else if (ratio >= 0.75) {
      nudges.push({
        id: `limit-near-${cat}`,
        tone: "info",
        message: `${cat.charAt(0).toUpperCase() + cat.slice(1)} is at ${Math.round(ratio * 100)}% of your ₹${Math.round(limit)} monthly cap.`,
      });
    }
  }

  if (remainingMonthInr === 0 && discretionaryPoolInr > 0) {
    nudges.push({
      id: "pool-depleted",
      tone: "warn",
      message: `Discretionary pool reached ₹0; new spending dips into your ₹${Math.round(params.savingsGoalInr)} savings goal.`,
    });
  } else if (nudges.length === 0) {
    nudges.push({
      id: "on-track",
      tone: "positive",
      message: `You're pacing well — ₹${safeToSpendTodayInr}/day keeps your ₹${Math.round(params.savingsGoalInr)} savings goal intact.`,
    });
  }

  return {
    discretionaryPoolInr,
    spentTotalInr: params.spentTotalInr,
    remainingMonthInr,
    remainingDays,
    safeToSpendTodayInr,
    nudges,
  };
}
