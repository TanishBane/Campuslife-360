export interface ParsedSmsExpense {
  amountInr: number;
  merchant: string;
  redactedSummary: string;
}

const AMOUNT_REGEX = /(?:rs\.?|inr|₹)\s*([0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?)/i;
const MERCHANT_REGEX =
  /(?:to|at|towards|vpa|info[:\s]+)\s*([A-Za-z0-9@._&\-\s]{2,40}?)(?=\s+(?:on|via|ref|upi|avl|bal|is|for|\.)|$)/i;

/**
 * Strips bank account numbers, card digits, and account balances before persisting.
 */
export function redactSmsSensitiveFields(rawSms: string): string {
  return rawSms
    .replace(
      /\b(?:a\/c|acct?|account)\s*(?:no\.?|number|ending)?\s*[:#-]?\s*[xX*\d-]{3,}/gi,
      "A/c [REDACTED]"
    )
    .replace(
      /\b(?:debit\s+|credit\s+)?card\s*(?:ending|no\.?|number)?\s*[:#-]?\s*[xX*\d-]{3,}/gi,
      "Card [REDACTED]"
    )
    .replace(
      /\b(?:(?:available|avl\.?|closing)\s*bal(?:ance)?|bal(?:ance)?)\s*(?:is|:)?\s*(?:rs\.?|inr|₹)?\s*[0-9,]+(?:\.[0-9]{1,2})?/gi,
      "Balance [REDACTED]"
    )
    .trim();
}

export function parseIndianBankSms(rawSms: string): ParsedSmsExpense | null {
  const amountMatch = rawSms.match(AMOUNT_REGEX);
  if (!amountMatch) return null;

  const amountInr = Number(amountMatch[1].replace(/,/g, ""));
  if (!Number.isFinite(amountInr) || amountInr <= 0) return null;

  const merchantMatch = rawSms.match(MERCHANT_REGEX);
  const rawMerchant = merchantMatch?.[1]?.replace(/[,.\-]+$/, "").trim();
  const merchant = rawMerchant || "UPI Transfer";

  const redacted = redactSmsSensitiveFields(rawSms);
  const summary = redacted.length > 90 ? `${redacted.slice(0, 87)}...` : redacted;

  return {
    amountInr,
    merchant,
    redactedSummary: `Parsed SMS: ${merchant} (₹${amountInr}) — ${summary}`,
  };
}
