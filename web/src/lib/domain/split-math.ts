export interface SplitMemberInfo {
  id: number;
  name: string;
  upiId: string;
}

export interface SplitExpenseRecord {
  id: number;
  paidByMemberId: number;
  amountInr: number;
}

export interface SplitShareRecord {
  expenseId: number;
  memberId: number;
  amountInr: number;
}

export interface SplitSettlementRecord {
  fromMemberId: number;
  toMemberId: number;
  amountInr: number;
}

export interface MemberBalance {
  memberId: number;
  name: string;
  upiId: string;
  paidInr: number;
  owedShareInr: number;
  netInr: number; // +ve => should receive, -ve => owes
}

export interface MinimalTransfer {
  fromMemberId: number;
  fromName: string;
  toMemberId: number;
  toName: string;
  toUpiId: string;
  amountInr: number;
}

export function roundInr(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeEqualSplit(
  amountInr: number,
  memberIds: number[]
): Array<{ memberId: number; amountInr: number }> {
  if (memberIds.length === 0) return [];
  if (!Number.isFinite(amountInr) || amountInr <= 0) {
    return memberIds.map((memberId) => ({ memberId, amountInr: 0 }));
  }
  const totalPaise = Math.round(amountInr * 100);
  const basePaise = Math.floor(totalPaise / memberIds.length);
  let remainder = totalPaise - basePaise * memberIds.length;

  return memberIds.map((memberId) => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    return {
      memberId,
      amountInr: (basePaise + extra) / 100,
    };
  });
}

export function computeNetBalances(
  members: SplitMemberInfo[],
  expenses: SplitExpenseRecord[],
  shares: SplitShareRecord[],
  settlements: SplitSettlementRecord[]
): MemberBalance[] {
  const paidMap = new Map<number, number>();
  const shareMap = new Map<number, number>();

  for (const exp of expenses) {
    paidMap.set(exp.paidByMemberId, (paidMap.get(exp.paidByMemberId) ?? 0) + exp.amountInr);
  }
  for (const sh of shares) {
    shareMap.set(sh.memberId, (shareMap.get(sh.memberId) ?? 0) + sh.amountInr);
  }

  // Settlements reduce debtor's negative balance and creditor's positive balance
  const settledAdjustment = new Map<number, number>();
  for (const st of settlements) {
    settledAdjustment.set(st.fromMemberId, (settledAdjustment.get(st.fromMemberId) ?? 0) + st.amountInr);
    settledAdjustment.set(st.toMemberId, (settledAdjustment.get(st.toMemberId) ?? 0) - st.amountInr);
  }

  return members.map((m) => {
    const paidInr = roundInr(paidMap.get(m.id) ?? 0);
    const owedShareInr = roundInr(shareMap.get(m.id) ?? 0);
    const netInr = roundInr(paidInr - owedShareInr + (settledAdjustment.get(m.id) ?? 0));
    return {
      memberId: m.id,
      name: m.name,
      upiId: m.upiId,
      paidInr,
      owedShareInr,
      netInr,
    };
  });
}

export function computeMinimalTransfers(balances: MemberBalance[]): MinimalTransfer[] {
  const debtors = balances
    .filter((b) => b.netInr < -0.01)
    .map((b) => ({ ...b, remaining: Math.abs(b.netInr) }))
    .sort((a, b) => b.remaining - a.remaining);

  const creditors = balances
    .filter((b) => b.netInr > 0.01)
    .map((b) => ({ ...b, remaining: b.netInr }))
    .sort((a, b) => b.remaining - a.remaining);

  const transfers: MinimalTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const amt = roundInr(Math.min(debtor.remaining, creditor.remaining));

    if (amt > 0.01) {
      transfers.push({
        fromMemberId: debtor.memberId,
        fromName: debtor.name,
        toMemberId: creditor.memberId,
        toName: creditor.name,
        toUpiId: creditor.upiId,
        amountInr: amt,
      });
    }

    debtor.remaining = roundInr(debtor.remaining - amt);
    creditor.remaining = roundInr(creditor.remaining - amt);

    if (debtor.remaining <= 0.01) i += 1;
    if (creditor.remaining <= 0.01) j += 1;
  }

  return transfers;
}
