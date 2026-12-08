import { describe, expect, it } from "vitest";
import { computeSafeToSpend } from "@/lib/domain/budget-nudges";
import { parseIndianBankSms, redactSmsSensitiveFields } from "@/lib/domain/sms-parser";

describe("sms-parser and budget-nudges", () => {
  it("parses Indian bank/UPI SMS and redacts account numbers & balances", () => {
    const raw =
      "Rs. 145.00 debited from A/c XX4821 on 08-12-26 to NM Canteen via UPI Ref 612345. Avl Bal Rs. 8,420.50";
    const redacted = redactSmsSensitiveFields(raw);
    expect(redacted).not.toContain("4821");
    expect(redacted).not.toContain("8,420.50");
    expect(redacted).toContain("[REDACTED]");

    const parsed = parseIndianBankSms(raw);
    expect(parsed).not.toBeNull();
    expect(parsed!.amountInr).toBe(145);
    expect(parsed!.merchant).toContain("NM Canteen");
    expect(parsed!.redactedSummary).not.toContain("4821");
    expect(parsed!.redactedSummary).not.toContain("8,420.50");
  });

  it("computes Safe-to-Spend today and triggers friendly category nudges", () => {
    const res = computeSafeToSpend({
      monthlyAllowanceInr: 12000,
      fixedCostsInr: 4500,
      savingsGoalInr: 2500,
      spentTotalInr: 2000,
      categoryTotals: { cafe: 900, canteen: 500 },
      categoryLimits: { cafe: 1000, canteen: 1800 },
      remainingDaysInMonth: 15,
    });

    expect(res.discretionaryPoolInr).toBe(5000);
    expect(res.remainingMonthInr).toBe(3000);
    expect(res.safeToSpendTodayInr).toBe(200);
    expect(res.nudges.some((n) => n.id === "limit-near-cafe")).toBe(true);
  });
});
