import Link from "next/link";
import { ArrowLeft, RefreshCw, WifiOff } from "lucide-react";
import { Card, CardContent, DemoDataBadge, StatusPill } from "@/components/shared";

export default function OfflinePage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-2 py-8">
      <Card className="w-full max-w-md">
        <CardContent className="p-7 text-center sm:p-8">
          <div className="mb-4 flex items-center justify-center gap-2">
            <StatusPill status="watch" label="Offline mode" />
            <DemoDataBadge />
          </div>

          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--accent-bg)]">
            <WifiOff className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </div>

          <h1 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            You&apos;re offline right now
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            CampusLife 360 cached the shell on this device, but this route needs an active local
            server or network connection to load SQLite records.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Home
            </Link>
            <Link
              href="/attendance"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-muted)]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Open Attendance
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
