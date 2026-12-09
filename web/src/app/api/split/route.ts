import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  addSplitExpense,
  createSplitGroup,
  getSplitGroups,
  recordSettlement,
} from "@/db/repositories/split.repo";
import { apiErrorResponse, parseJsonBody } from "@/lib/api-response";

export async function GET() {
  try {
    return NextResponse.json({ groups: await getSplitGroups() });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

const splitActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_group"),
    name: z.string().trim().min(2).max(100),
    kind: z.enum(["outing", "pg", "fest"]),
    members: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(60),
          upiId: z.string().trim().max(100).default(""),
          isCurrentUser: z.boolean().optional(),
        })
      )
      .min(2)
      .max(25),
  }),
  z.object({
    action: z.literal("add_expense"),
    groupId: z.number().int().positive(),
    title: z.string().trim().min(1).max(120),
    paidByMemberId: z.number().int().positive(),
    amountInr: z.number().finite().positive().max(1_000_000),
    splitMode: z.enum(["equal", "itemized"]),
    memberIds: z.array(z.number().int().positive()).optional(),
    items: z
      .array(
        z.object({
          memberId: z.number().int().positive(),
          itemLabel: z.string().trim().max(80).default("Item"),
          amountInr: z.number().finite().nonnegative().max(1_000_000),
        })
      )
      .optional(),
  }),
  z.object({
    action: z.literal("settle"),
    groupId: z.number().int().positive(),
    fromMemberId: z.number().int().positive(),
    toMemberId: z.number().int().positive(),
    amountInr: z.number().finite().positive().max(1_000_000),
  }),
]);

export async function POST(request: NextRequest) {
  try {
    const data = await parseJsonBody(request, splitActionSchema);

    if (data.action === "create_group") {
      await createSplitGroup(data);
    } else if (data.action === "add_expense") {
      await addSplitExpense(data);
    } else {
      await recordSettlement(data);
    }

    return NextResponse.json({ groups: await getSplitGroups() });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
