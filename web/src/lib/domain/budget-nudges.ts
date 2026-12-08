export type ExpenseCategory =
  | "canteen"
  | "commute"
  | "cafe"
  | "subscriptions"
  | "stationery"
  | "fest"
  | "other";

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "canteen",
  "commute",
  "cafe",
  "subscriptions",
  "stationery",
  "fest",
  "other",
];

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
  const discretionaryPoolInr = Math.max(
    0,
    params.monthlyAllowanceInr - params.fixedCostsInr - params.savingsGoalInr
  );
  const remainingMonthInr = Math.max(0, discretionaryPoolInr - params.spentTotalInr);
  const remainingDays = Math.max(1, params.remainingDaysInMonth);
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
