import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  addCoachExpense,
  correctExpenseCategory,
  createSavingsGoal,
  deleteSavingsGoal,
  getCoachDashboard,
  updateBudgetProfile,
  updateCategoryLimit,
  updateSavingsGoal,
} from "@/db/repositories/coach.repo";
import { apiErrorResponse, parseJsonBody, UnprocessableError } from "@/lib/api-response";
import {
  COACH_CATEGORIES,
  EXPENSE_CATEGORIES,
  type CoachCategory,
  type ExpenseCategory,
} from "@/lib/domain/budget-nudges";
import { parseIndianBankSms } from "@/lib/domain/sms-parser";

function splitCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export async function GET() {
  try {
    return NextResponse.json(await getCoachDashboard());
  } catch (err) {
    return apiErrorResponse(err);
  }
}

const coachActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_manual"),
    amountInr: z.number().finite().positive().max(1_000_000),
    merchant: z.string().trim().min(1).max(120),
    category: z.string().trim().default("auto"),
  }),
  z.object({
    action: z.literal("parse_sms"),
    smsText: z.string().trim().min(5).max(2000),
  }),
  z.object({
    action: z.literal("import_csv"),
    csvText: z.string().trim().min(5).max(100_000),
  }),
  z.object({
    action: z.literal("correct_category"),
    expenseId: z.number().int().positive(),
    category: z.enum(EXPENSE_CATEGORIES as [ExpenseCategory, ...ExpenseCategory[]]),
  }),
  z.object({
    action: z.literal("update_budget"),
    monthlyAllowanceInr: z.number().finite().nonnegative().max(10_000_000),
    fixedCostsInr: z.number().finite().nonnegative().max(10_000_000),
    savingsGoalInr: z.number().finite().nonnegative().max(10_000_000),
  }),
  z.object({
    action: z.literal("update_category_limit"),
    category: z.enum(COACH_CATEGORIES as unknown as [CoachCategory, ...CoachCategory[]]),
    monthlyLimitInr: z.number().finite().nonnegative().max(10_000_000),
  }),
  z.object({
    action: z.literal("create_goal"),
    label: z.string().trim().min(2).max(100),
    targetInr: z.number().finite().positive().max(10_000_000),
    savedInr: z.number().finite().nonnegative().max(10_000_000).optional(),
    targetDate: z.string().trim().max(32).optional(),
  }),
  z.object({
    action: z.literal("update_goal"),
    goalId: z.number().int().positive(),
    label: z.string().trim().min(2).max(100).optional(),
    targetInr: z.number().finite().positive().max(10_000_000).optional(),
    savedInr: z.number().finite().nonnegative().max(10_000_000).optional(),
    targetDate: z.string().trim().max(32).optional(),
  }),
  z.object({
    action: z.literal("delete_goal"),
    goalId: z.number().int().positive(),
  }),
]);

export async function POST(request: NextRequest) {
  try {
    const data = await parseJsonBody(request, coachActionSchema);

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
        throw new UnprocessableError(
          "Could not detect an INR/Rs amount in that SMS text.",
          "SMS_PARSE_FAILED"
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
      let importedCount = 0;
      for (const line of lines) {
        if (/^merchant\s*,/i.test(line)) continue;
        const parts = splitCsvRow(line);
        const merchant = parts[0];
        const amt = Number(parts[1]?.replace(/[₹,\s]/g, ""));
        if (merchant && Number.isFinite(amt) && amt > 0) {
          await addCoachExpense({
            amountInr: amt,
            merchant,
            category: parts[2] || "auto",
            source: "csv",
          });
          importedCount += 1;
        }
      }
      if (importedCount === 0) {
        throw new UnprocessableError(
          "No valid expense rows found in CSV (expected: merchant,amount,category).",
          "CSV_EMPTY"
        );
      }
    } else if (data.action === "correct_category") {
      await correctExpenseCategory(data.expenseId, data.category);
    } else if (data.action === "update_budget") {
      await updateBudgetProfile({
        monthlyAllowanceInr: data.monthlyAllowanceInr,
        fixedCostsInr: data.fixedCostsInr,
        savingsGoalInr: data.savingsGoalInr,
      });
    } else if (data.action === "update_category_limit") {
      await updateCategoryLimit(data.category, data.monthlyLimitInr);
    } else if (data.action === "create_goal") {
      await createSavingsGoal({
        label: data.label,
        targetInr: data.targetInr,
        savedInr: data.savedInr,
        targetDate: data.targetDate,
      });
    } else if (data.action === "update_goal") {
      await updateSavingsGoal({
        goalId: data.goalId,
        label: data.label,
        targetInr: data.targetInr,
        savedInr: data.savedInr,
        targetDate: data.targetDate,
      });
    } else {
      await deleteSavingsGoal(data.goalId);
    }

    return NextResponse.json(await getCoachDashboard());
  } catch (err) {
    return apiErrorResponse(err);
  }
}
