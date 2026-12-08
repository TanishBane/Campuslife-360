import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  addSplitExpense,
  createSplitGroup,
  getSplitGroups,
  recordSettlement,
} from "@/db/repositories/split.repo";

export async function GET() {
  return NextResponse.json({ groups: await getSplitGroups() });
}

const splitActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_group"),
    name: z.string().min(2),
    kind: z.enum(["outing", "pg", "fest"]),
    members: z
      .array(
        z.object({
          name: z.string().min(1),
          upiId: z.string().default(""),
          isCurrentUser: z.boolean().optional(),
        })
      )
      .min(2),
  }),
  z.object({
    action: z.literal("add_expense"),
    groupId: z.number().int().positive(),
    title: z.string().min(1),
    paidByMemberId: z.number().int().positive(),
    amountInr: z.number().positive(),
    splitMode: z.enum(["equal", "itemized"]),
    memberIds: z.array(z.number().int().positive()).optional(),
    items: z
      .array(
        z.object({
          memberId: z.number().int().positive(),
          itemLabel: z.string().default("Item"),
          amountInr: z.number().nonnegative(),
        })
      )
      .optional(),
  }),
  z.object({
    action: z.literal("settle"),
    groupId: z.number().int().positive(),
    fromMemberId: z.number().int().positive(),
    toMemberId: z.number().int().positive(),
    amountInr: z.number().positive(),
  }),
]);

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = splitActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  if (data.action === "create_group") {
    await createSplitGroup(data);
  } else if (data.action === "add_expense") {
    await addSplitExpense(data);
  } else {
    await recordSettlement(data);
  }

  return NextResponse.json({ groups: await getSplitGroups() });
}
