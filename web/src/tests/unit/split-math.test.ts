import { describe, expect, it } from "vitest";
import {
  computeEqualSplit,
  computeMinimalTransfers,
  computeNetBalances,
} from "@/lib/domain/split-math";
import { buildPoliteWhatsAppReminder, buildUpiDeepLink } from "@/lib/domain/upi-link";

describe("split-math", () => {
  it("splits amounts equally with exact paise rounding", () => {
    const shares = computeEqualSplit(100, [1, 2, 3]);
    expect(shares.map((s) => s.amountInr)).toEqual([33.34, 33.33, 33.33]);
    const total = shares.reduce((acc, s) => acc + s.amountInr, 0);
    expect(Math.round(total * 100) / 100).toBe(100);
  });

  it("computes net balances and minimal-transfer settle-up", () => {
    const members = [
      { id: 1, name: "Aarav", upiId: "aarav@okaxis" },
      { id: 2, name: "Riya", upiId: "riya@okicici" },
      { id: 3, name: "Kabir", upiId: "kabir@oksbi" },
    ];
    const expenses = [{ id: 10, paidByMemberId: 2, amountInr: 360 }];
    const shares = [
      { expenseId: 10, memberId: 1, amountInr: 120 },
      { expenseId: 10, memberId: 2, amountInr: 120 },
      { expenseId: 10, memberId: 3, amountInr: 120 },
    ];

    const balances = computeNetBalances(members, expenses, shares, []);
    expect(balances.find((b) => b.memberId === 2)?.netInr).toBe(240);
    expect(balances.find((b) => b.memberId === 1)?.netInr).toBe(-120);

    const transfers = computeMinimalTransfers(balances);
    expect(transfers).toHaveLength(2);
    expect(transfers.every((t) => t.toMemberId === 2 && t.amountInr === 120)).toBe(true);

    // After Aarav settles 120, only Kabir owes 120
    const afterSettle = computeNetBalances(members, expenses, shares, [
      { fromMemberId: 1, toMemberId: 2, amountInr: 120 },
    ]);
    const remaining = computeMinimalTransfers(afterSettle);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].fromMemberId).toBe(3);
  });

  it("builds valid UPI deep links and polite WhatsApp reminders", () => {
    const link = buildUpiDeepLink({
      pa: "riya.demo@okicici",
      pn: "Riya",
      am: 120,
      tn: "Canteen Split",
    });
    expect(link).toContain("upi://pay?");
    expect(link).toContain("pa=riya.demo%40okicici");
    expect(link).toContain("am=120.00");
    expect(link).toContain("cu=INR");

    const msg = buildPoliteWhatsAppReminder({
      fromName: "Aarav",
      toName: "Riya",
      amountInr: 120,
      groupName: "Canteen",
      upiId: "riya.demo@okicici",
    });
    expect(msg).toContain("₹120");
    expect(msg).toContain("where supported");
  });
});
