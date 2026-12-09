export function buildUpiDeepLink(params: {
  pa: string;
  pn: string;
  am: number;
  tn?: string;
}): string {
  const safeAmount = Number.isFinite(params.am) ? Math.max(0, params.am) : 0;
  const query = new URLSearchParams({
    pa: params.pa.trim() || "campus.demo@upi",
    pn: params.pn.trim() || "Campus Member",
    am: safeAmount.toFixed(2),
    cu: "INR",
    tn: (params.tn ?? "CampusLife 360 Split").slice(0, 60),
  });
  return `upi://pay?${query.toString()}`;
}

export function buildPoliteWhatsAppReminder(params: {
  fromName: string;
  toName: string;
  amountInr: number;
  groupName: string;
  upiId?: string;
}): string {
  const upiPart = params.upiId ? ` on UPI (${params.upiId})` : "";
  return `Hey ${params.fromName}! Quick reminder for our "${params.groupName}" split — ₹${params.amountInr.toFixed(0)} is due to ${params.toName}${upiPart} (where supported). No rush, thanks!`;
}
