import Link from "next/link";
import { DemoDataBadge, PrototypeBadge } from "@/components/shared/Badges";

export function PillarPlaceholder({
  title,
  phase,
  summary,
}: {
  title: string;
  phase: string;
  summary: string;
}) {
  return (
    <div className="surface-card rounded-xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center gap-2">
        <DemoDataBadge />
        <PrototypeBadge />
      </div>
      <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">{summary}</p>
      <div className="mt-4 inline-flex rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-soft-fg)]">
        Scheduled for {phase}
      </div>
      <div className="mt-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium transition-colors hover:bg-[var(--bg-muted)]"
        >
          Back to Command Centre
        </Link>
      </div>
    </div>
  );
}
