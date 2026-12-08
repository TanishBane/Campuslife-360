import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  addCoachExpense,
  correctExpenseCategory,
  getCoachDashboard,
  updateBudgetProfile,
} from "@/db/repositories/coach.repo";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/domain/budget-nudges";
import { parseIndianBankSms } from "@/lib/domain/sms-parser";

export async function GET() {
  return NextResponse.json(await getCoachDashboard());
}

const coachActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_manual"),
    amountInr: z.number().positive(),
    merchant: z.string().min(1),
    category: z.string().default("auto"),
  }),
  z.object({
    action: z.literal("parse_sms"),
    smsText: z.string().min(5),
  }),
  z.object({
    action: z.literal("import_csv"),
    csvText: z.string().min(5),
  }),
  z.object({
    action: z.literal("correct_category"),
    expenseId: z.number().int().positive(),
    category: z.enum(EXPENSE_CATEGORIES as [ExpenseCategory, ...ExpenseCategory[]]),
  }),
  z.object({
    action: z.literal("update_budget"),
    monthlyAllowanceInr: z.number().nonnegative(),
    fixedCostsInr: z.number().nonnegative(),
    savingsGoalInr: z.number().nonnegative(),
  }),
]);

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = coachActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  if (data.action === "add_manual") {
    await addCoachExpense({
      amountInr: data.amountInr,
      merchant: data.merchant,
      category: data.category,
      source: "manual",
    });
  } else if (data.action === "parse_sms") {
    const sms = parseIndianBankSms(data.smsText);
    if (!sms) {
      return NextResponse.json(
        { error: "Could not detect an INR/Rs amount in that SMS text." },
        { status: 400 }
      );
    }
    await addCoachExpense({
      amountInr: sms.amountInr,
      merchant: sms.merchant,
      source: "sms",
      redactedSummary: sms.redactedSummary,
    });
  } else if (data.action === "import_csv") {
    const lines = data.csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      if (/^merchant|amount/i.test(line)) continue;
      const parts = line.split(",").map((p) => p.trim());
      const merchant = parts[0];
      const amt = Number(parts[1]);
      if (merchant && Number.isFinite(amt) && amt > 0) {
        await addCoachExpense({
          amountInr: amt,
          merchant,
          category: parts[2] || "auto",
          source: "csv",
        });
      }
    }
  } else if (data.action === "correct_category") {
    await correctExpenseCategory(data.expenseId, data.category);
  } else {
    await updateBudgetProfile({
      monthlyAllowanceInr: data.monthlyAllowanceInr,
      fixedCostsInr: data.fixedCostsInr,
      savingsGoalInr: data.savingsGoalInr,
    });
  }

  return NextResponse.json(await getCoachDashboard());
}
