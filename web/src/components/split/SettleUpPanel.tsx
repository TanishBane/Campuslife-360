"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  QrCode,
  Sparkles,
  X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { Card, StatusPill } from "@/components/shared";
import type { SplitGroupView } from "@/db/repositories/split.repo";
import type { MinimalTransfer } from "@/lib/domain/split-math";
import { buildPoliteWhatsAppReminder, buildUpiDeepLink } from "@/lib/domain/upi-link";

interface SettleUpPanelProps {
  group: SplitGroupView;
  isSettling: boolean;
  onSettle: (transfer: MinimalTransfer) => void;
}

export function SettleUpPanel({ group, isSettling, onSettle }: SettleUpPanelProps) {
  const [qrTransfer, setQrTransfer] = useState<MinimalTransfer | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const copyText = async (text: string, id: string, announcement: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedId(id);
      setStatusNote(announcement);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2500);
    } catch {
      setStatusNote("Clipboard blocked — copy manually from the modal.");
    }
  };

  return (
    <>
      <Card className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight">
              Minimal-Transfer Settle Up
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              UPI links &amp; QR appear when a recipient UPI ID is configured.
            </p>
          </div>
          {group.transfers.length > 0 && (
            <span className="shrink-0 rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--accent-soft-fg)]">
              {group.transfers.length} transfer{group.transfers.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        <div className="mt-4 space-y-3">
          {group.members.length === 0 ? (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-4 text-xs text-[var(--text-secondary)]">
              No members in this group yet. Add a group with participants to compute balances.
            </div>
          ) : group.transfers.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-emerald-600/20 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-800 dark:text-[#34D399]">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>All settled up! Zero pending transfers in {group.name}.</span>
            </div>
          ) : (
            group.transfers.map((t, i) => {
              const transferKey = `${t.fromMemberId}-${t.toMemberId}-${i}`;
              const hasUpi = Boolean(t.toUpiId && t.toUpiId.trim().length > 0);
              const isDemoUpi = hasUpi && /\.demo@/i.test(t.toUpiId);
              const reminder = buildPoliteWhatsAppReminder({
                fromName: t.fromName,
                toName: t.toName,
                amountInr: t.amountInr,
                groupName: group.name,
                upiId: hasUpi ? t.toUpiId : undefined,
              });
              const isCopied = copiedId === `wa-${transferKey}`;

              return (
                <article
                  key={transferKey}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                      <span className="truncate">{t.fromName}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{t.toName}</span>
                    </div>
                    <div className="shrink-0 rounded-md bg-[var(--accent-soft)] px-2.5 py-1 font-display text-base font-bold tabular-nums text-[var(--accent-soft-fg)]">
                      ₹{t.amountInr.toFixed(0)}
                    </div>
                  </div>

                  {hasUpi ? (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                      <span>
                        UPI ID: <span className="font-mono text-[var(--text-primary)]">{t.toUpiId}</span>
                      </span>
                      {isDemoUpi && (
                        <span className="rounded bg-[var(--bg-muted)] px-1.5 py-0.5 text-[10px] font-medium">
                          Demo VPA
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                      <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>No recipient UPI ID configured — record as simulated settlement</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {hasUpi && (
                      <button
                        type="button"
                        onClick={() => setQrTransfer(t)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
                      >
                        <QrCode className="h-4 w-4" aria-hidden="true" />
                        UPI Pay / QR
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          reminder,
                          `wa-${transferKey}`,
                          `Copied polite WhatsApp reminder for ${t.fromName}.`
                        )
                      }
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-muted)]"
                    >
                      {isCopied ? (
                        <Check
                          className="h-4 w-4 text-emerald-600 dark:text-[#34D399]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                      {isCopied ? "Copied!" : "WhatsApp Reminder"}
                    </button>

                    <button
                      type="button"
                      disabled={isSettling}
                      onClick={() => onSettle(t)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-emerald-600/25 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-500/20 disabled:opacity-60 dark:text-[#34D399]"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {hasUpi ? "Mark Settled" : "Record Demo Settlement"}
                    </button>
                  </div>
                </article>
              );
            })
          )}

          <div role="status" aria-live="polite" className="min-h-4">
            {statusNote && (
              <p className="text-xs font-medium text-emerald-700 dark:text-[#34D399]">
                {statusNote}
              </p>
            )}
          </div>
        </div>

        {/* Individual Member Balances */}
        {group.balances.length > 0 && (
          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Individual Balances
            </h3>
            <ul className="mt-3 space-y-2">
              {group.balances.map((b) => {
                const isCreditor = b.netInr > 0.01;
                const isDebtor = b.netInr < -0.01;
                return (
                  <li
                    key={b.memberId}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[var(--text-primary)]">
                        {b.name}
                      </div>
                      <div className="text-[11px] tabular-nums text-[var(--text-secondary)]">
                        Paid ₹{b.paidInr.toFixed(0)} · Share ₹{b.owedShareInr.toFixed(0)}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 tabular-nums">
                      <StatusPill
                        status={isCreditor ? "safe" : isDebtor ? "danger" : "neutral"}
                        label={
                          isCreditor
                            ? `+₹${b.netInr.toFixed(0)} owed to them`
                            : isDebtor
                              ? `-₹${Math.abs(b.netInr).toFixed(0)} owes`
                              : "Settled"
                        }
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Card>

      {/* Accessible UPI Payment / QR Modal (only opens when recipient UPI ID exists) */}
      <Dialog.Root open={!!qrTransfer} onOpenChange={(o) => !o && setQrTransfer(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
          <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-sm -translate-y-1/2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-popover)] focus:outline-none">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Dialog.Title className="font-display text-lg font-semibold">
                  UPI Payment (where supported)
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-xs text-[var(--text-secondary)]">
                  Scan QR or launch an installed UPI app on mobile.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close payment modal"
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            {qrTransfer && qrTransfer.toUpiId && (() => {
              const payeeUpi = qrTransfer.toUpiId.trim();
              const isDemoVpa = /\.demo@/i.test(payeeUpi);
              const upiLink = buildUpiDeepLink({
                pa: payeeUpi,
                pn: qrTransfer.toName,
                am: qrTransfer.amountInr,
                tn: group.name,
              });
              return (
                <div className="mt-4 text-center">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-xs">
                    <div className="text-[var(--text-secondary)]">
                      {qrTransfer.fromName} pays{" "}
                      <span className="font-semibold text-[var(--text-primary)]">
                        {qrTransfer.toName}
                      </span>
                    </div>
                    <div className="mt-1 font-display text-2xl font-bold tabular-nums">
                      ₹{qrTransfer.amountInr.toFixed(2)}
                    </div>
                    <div className="mt-1.5 flex items-center justify-center gap-2">
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {payeeUpi}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(payeeUpi, "modal-upi", `Copied UPI ID ${payeeUpi}.`)
                        }
                        aria-label={`Copy UPI ID ${payeeUpi}`}
                        className="inline-flex min-h-8 items-center gap-1 rounded border border-[var(--border-subtle)] px-2 text-[11px] font-medium hover:bg-[var(--bg-muted)]"
                      >
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        {copiedId === "modal-upi" ? "Copied" : "Copy ID"}
                      </button>
                    </div>
                  </div>

                  <div className="mx-auto mt-4 inline-flex rounded-xl border border-[var(--border-subtle)] bg-white p-4">
                    <QRCodeSVG
                      value={upiLink}
                      size={168}
                      title={`UPI payment QR code for ${qrTransfer.toName}, ₹${qrTransfer.amountInr.toFixed(2)}`}
                    />
                  </div>

                  <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {isDemoVpa
                      ? "Demo VPA configured for prototype testing — use Mark Settled to simulate settlement locally."
                      : "Deep link opens installed UPI apps where supported by your browser/device."}
                  </p>

                  <div className="mt-4 flex flex-col gap-2">
                    <a
                      href={upiLink}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      Open UPI App (where supported)
                    </a>
                    <button
                      type="button"
                      disabled={isSettling}
                      onClick={() => {
                        onSettle(qrTransfer);
                        setQrTransfer(null);
                      }}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-4 py-2 text-sm font-semibold hover:bg-[var(--bg-muted)] disabled:opacity-60"
                    >
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-600 dark:text-[#34D399]"
                        aria-hidden="true"
                      />
                      Mark Settled (Simulated)
                    </button>
                  </div>
                </div>
              );
            })()}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
