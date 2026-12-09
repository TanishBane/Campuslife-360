import { StatusPill, type SemanticStatus } from "@/components/shared";
import type { VerificationState } from "@/db/repositories/internhub.repo";

const STATE_STATUS_MAP: Record<VerificationState, SemanticStatus> = {
  verification_pending: "neutral",
  basic_checked: "info",
  additional_verified: "safe",
  flagged_for_review: "danger",
};

export function VerificationBadge({
  state,
  label,
  size = "sm",
}: {
  state: VerificationState;
  label: string;
  size?: "sm" | "md";
}) {
  return <StatusPill status={STATE_STATUS_MAP[state]} label={label} size={size} />;
}
