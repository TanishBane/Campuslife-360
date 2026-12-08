import { desc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import {
  splitExpenses,
  splitGroups,
  splitMembers,
  splitSettlements,
  splitShares,
} from "@/db/schema.sqlite";
import { seedDemoData } from "@/db/seed";
import { NotFoundError, UnprocessableError } from "@/lib/api-response";
import {
  computeEqualSplit,
  computeMinimalTransfers,
  computeNetBalances,
  roundInr,
  type MemberBalance,
  type MinimalTransfer,
} from "@/lib/domain/split-math";

export interface SplitGroupView {
  id: number;
  name: string;
  kind: "outing" | "pg" | "fest";
  isDemo: boolean;
  members: Array<{ id: number; name: string; upiId: string; isCurrentUser: boolean }>;
  expenses: Array<{
    id: number;
    title: string;
    paidByMemberId: number;
    paidByName: string;
    amountInr: number;
    splitMode: "equal" | "itemized";
    createdAt: string;
  }>;
  balances: MemberBalance[];
  transfers: MinimalTransfer[];
  settledCount: number;
}

export async function getSplitGroups(): Promise<SplitGroupView[]> {
  await ensureDbReady();
  await seedDemoData(false);

  const groups = await db.select().from(splitGroups).orderBy(desc(splitGroups.id));
  const members = await db.select().from(splitMembers);
  const expenses = await db.select().from(splitExpenses).orderBy(desc(splitExpenses.id));
  const shares = await db.select().from(splitShares);
  const settlements = await db.select().from(splitSettlements);

  return groups.map((g) => {
    const gMembers = members.filter((m) => m.groupId === g.id);
    const memberNameMap = new Map(gMembers.map((m) => [m.id, m.name]));
    const gExpenses = expenses.filter((e) => e.groupId === g.id);
    const expenseIds = new Set(gExpenses.map((e) => e.id));
    const gShares = shares.filter((s) => expenseIds.has(s.expenseId));
    const gSettlements = settlements.filter((s) => s.groupId === g.id);

    const balances = computeNetBalances(
      gMembers.map((m) => ({ id: m.id, name: m.name, upiId: m.upiId })),
      gExpenses.map((e) => ({ id: e.id, paidByMemberId: e.paidByMemberId, amountInr: e.amountInr })),
      gShares.map((s) => ({ expenseId: s.expenseId, memberId: s.memberId, amountInr: s.amountInr })),
      gSettlements.map((s) => ({
        fromMemberId: s.fromMemberId,
        toMemberId: s.toMemberId,
        amountInr: s.amountInr,
      }))
    );

    const transfers = computeMinimalTransfers(balances);

    return {
      id: g.id,
      name: g.name,
      kind: g.kind as "outing" | "pg" | "fest",
      isDemo: g.isDemo,
      members: gMembers.map((m) => ({
        id: m.id,
        name: m.name,
        upiId: m.upiId,
        isCurrentUser: m.isCurrentUser,
      })),
      expenses: gExpenses.map((e) => ({
        id: e.id,
        title: e.title,
        paidByMemberId: e.paidByMemberId,
        paidByName: memberNameMap.get(e.paidByMemberId) ?? "Member",
        amountInr: e.amountInr,
        splitMode: e.splitMode as "equal" | "itemized",
        createdAt: e.createdAt,
      })),
      balances,
      transfers,
      settledCount: gSettlements.length,
    };
  });
}

export async function createSplitGroup(params: {
  name: string;
  kind: "outing" | "pg" | "fest";
  members: Array<{ name: string; upiId: string; isCurrentUser?: boolean }>;
}): Promise<number> {
  await ensureDbReady();
  const [group] = await db
    .insert(splitGroups)
    .values({
      name: params.name.trim(),
      kind: params.kind,
      createdAt: new Date().toISOString(),
      isDemo: false,
    })
    .returning();

  const hasCurrentUser = params.members.some((m) => m.isCurrentUser);
  let assignedCurrent = false;
  await db.insert(splitMembers).values(
    params.members.map((m, idx) => {
      const isCurrent = hasCurrentUser ? Boolean(m.isCurrentUser) && !assignedCurrent : idx === 0;
      if (isCurrent) assignedCurrent = true;
      return {
        groupId: group.id,
        name: m.name.trim(),
        upiId: m.upiId.trim(),
        isCurrentUser: isCurrent,
      };
    })
  );

  return group.id;
}

export async function addSplitExpense(params: {
  groupId: number;
  title: string;
  paidByMemberId: number;
  amountInr: number;
  splitMode: "equal" | "itemized";
  memberIds?: number[];
  items?: Array<{ memberId: number; itemLabel: string; amountInr: number }>;
}): Promise<void> {
  await ensureDbReady();

  const [group] = await db.select().from(splitGroups).where(eq(splitGroups.id, params.groupId));
  if (!group) throw new NotFoundError("Split group not found");

  const groupMembers = await db
    .select()
    .from(splitMembers)
    .where(eq(splitMembers.groupId, params.groupId));
  const memberIdSet = new Set(groupMembers.map((m) => m.id));

  if (!memberIdSet.has(params.paidByMemberId)) {
    throw new UnprocessableError("Payer must belong to this split group.");
  }

  if (params.splitMode === "equal") {
    const targetIds =
      params.memberIds && params.memberIds.length > 0
        ? Array.from(new Set(params.memberIds))
        : groupMembers.map((m) => m.id);
    if (targetIds.length === 0 || targetIds.some((id) => !memberIdSet.has(id))) {
      throw new UnprocessableError("All split members must belong to this group.");
    }

    const shares = computeEqualSplit(params.amountInr, targetIds);
    await db.transaction(async (tx) => {
      const [expense] = await tx
        .insert(splitExpenses)
        .values({
          groupId: params.groupId,
          title: params.title.trim(),
          paidByMemberId: params.paidByMemberId,
          amountInr: roundInr(params.amountInr),
          splitMode: params.splitMode,
          createdAt: new Date().toISOString(),
        })
        .returning();

      await tx.insert(splitShares).values(
        shares.map((s) => ({
          expenseId: expense.id,
          memberId: s.memberId,
          itemLabel: "Equal share",
          amountInr: s.amountInr,
        }))
      );
    });
    return;
  }

  if (!params.items || params.items.length === 0) {
    throw new UnprocessableError("Itemized split requires at least one item.");
  }
  if (params.items.some((it) => !memberIdSet.has(it.memberId))) {
    throw new UnprocessableError("All itemized share members must belong to this group.");
  }
  const itemSum = roundInr(params.items.reduce((acc, it) => acc + it.amountInr, 0));
  if (Math.abs(itemSum - roundInr(params.amountInr)) > 0.05) {
    throw new UnprocessableError(
      `Itemized shares (₹${itemSum.toFixed(2)}) must match expense total (₹${roundInr(params.amountInr).toFixed(2)}).`
    );
  }

  await db.transaction(async (tx) => {
    const [expense] = await tx
      .insert(splitExpenses)
      .values({
        groupId: params.groupId,
        title: params.title.trim(),
        paidByMemberId: params.paidByMemberId,
        amountInr: roundInr(params.amountInr),
        splitMode: params.splitMode,
        createdAt: new Date().toISOString(),
      })
      .returning();

    await tx.insert(splitShares).values(
      params.items!.map((it) => ({
        expenseId: expense.id,
        memberId: it.memberId,
        itemLabel: it.itemLabel.trim() || "Item",
        amountInr: roundInr(it.amountInr),
      }))
    );
  });
}

export async function recordSettlement(params: {
  groupId: number;
  fromMemberId: number;
  toMemberId: number;
  amountInr: number;
}): Promise<void> {
  await ensureDbReady();
  const [group] = await db.select().from(splitGroups).where(eq(splitGroups.id, params.groupId));
  if (!group) throw new NotFoundError("Split group not found");

  if (params.fromMemberId === params.toMemberId) {
    throw new UnprocessableError("Payer and recipient cannot be the same member.");
  }

  const groupMembers = await db
    .select()
    .from(splitMembers)
    .where(eq(splitMembers.groupId, params.groupId));
  const memberIdSet = new Set(groupMembers.map((m) => m.id));
  if (!memberIdSet.has(params.fromMemberId) || !memberIdSet.has(params.toMemberId)) {
    throw new UnprocessableError("Both settlement members must belong to this group.");
  }

  await db.insert(splitSettlements).values({
    groupId: params.groupId,
    fromMemberId: params.fromMemberId,
    toMemberId: params.toMemberId,
    amountInr: roundInr(params.amountInr),
    settledAt: new Date().toISOString(),
  });
}
