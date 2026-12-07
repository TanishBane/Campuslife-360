import { PrototypeBadge } from "@/components/shared/Badges";

export default function SettingsPage() {
  return (
    <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-4">
      <PrototypeBadge />
      <h1 className="font-display text-2xl font-bold tracking-tight">Settings &amp; About</h1>
      <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
        CampusLife 360 is a competition prototype for Indian college students (initial context: NM
        College &amp; SVKM campuses, Vile Parle, Mumbai). Attendance threshold defaults to 75% and
        will be configurable here in Phase 2/5.
      </p>
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 p-4 text-xs text-[var(--text-secondary)] space-y-1">
        <div className="font-semibold text-[var(--text-primary)]">Honesty &amp; Architecture Notes</div>
        <p>• No automatic bank/UPI integration; expenses use manual, CSV, or redacted SMS input.</p>
        <p>• Web location only works while the app is open (no background tracking) and only prepares suggested entries.</p>
        <p>• All seeded data is clearly labeled &ldquo;Demo data&rdquo;.</p>
      </div>
    </div>
  );
}
