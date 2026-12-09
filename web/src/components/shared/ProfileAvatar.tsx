import { UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProfileAvatar({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]",
        className
      )}
    >
      <UserRound className="h-1/2 w-1/2" strokeWidth={1.75} />
    </span>
  );
}
