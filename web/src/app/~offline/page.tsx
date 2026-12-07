import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <div className="glass-card max-w-md rounded-2xl p-8">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
          <WifiOff className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight">You&apos;re offline</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          CampusLife 360 cached your shell, but this page needs a local or network connection to
          load fresh records.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent-bg)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
        >
          Back to Dashboard
        </Link>
      </div>
    </main>
  );
}
