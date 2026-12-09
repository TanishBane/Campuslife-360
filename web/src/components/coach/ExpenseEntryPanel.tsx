"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  MessageSquareText,
  Plus,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { COACH_CATEGORIES, COACH_CATEGORY_LABELS } from "@/lib/domain/budget-nudges";
import { parseIndianBankSms, redactSmsSensitiveFields } from "@/lib/domain/sms-parser";

const SAMPLE_SMS =
  "Rs. 165.00 debited from A/c XX4821 on 08-12-26 to Anand Stall Vada Pav via UPI Ref 789012. Avl Bal Rs. 6,410.00";

interface ExpenseEntryFormProps {
  isSubmitting: boolean;
  onMutate: (payload: Record<string, unknown>) => Promise<void>;
  onComplete?: () => void;
}

export function ExpenseEntryForm({
  isSubmitting,
  onMutate,
  onComplete,
}: ExpenseEntryFormProps) {
  const [tab, setTab] = useState<"manual" | "sms" | "csv">("manual");
  const [merchant, setMerchant] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("auto");
  const [smsText, setSmsText] = useState("");
  const [csvText, setCsvText] = useState("NM Canteen, 75, food\nBEST Bus, 25, commute");
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const smsPreview = useMemo(() => {
    const trimmed = smsText.trim();
    if (!trimmed) return null;
    return {
      redacted: redactSmsSensitiveFields(trimmed),
      parsed: parseIndianBankSms(trimmed),
    };
  }, [smsText]);

  const csvValidCount = useMemo(() => {
    return csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !/^merchant\s*,/i.test(l))
      .filter((line) => {
        const parts = line.split(",").map((p) => p.trim());
        const amt = Number(parts[1]?.replace(/[₹,\s]/g, ""));
        return Boolean(parts[0]) && Number.isFinite(amt) && amt > 0;
      }).length;
  }, [csvText]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);
    const amt = Number(amount);
    if (!merchant.trim()) {
      setFormError("Enter a merchant or description (e.g., NM Canteen).");
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError("Enter an amount greater than ₹0.");
      return;
    }
    await onMutate({
      action: "add_manual",
      merchant: merchant.trim(),
      amountInr: amt,
      category,
    });
    setSuccessMsg(`Logged ₹${amt.toFixed(0)} at ${merchant.trim()}.`);
    setMerchant("");
    setAmount("");
    onComplete?.();
  };

  const handleSmsSubmit = async () => {
    setFormError(null);
    setSuccessMsg(null);
    if (!smsText.trim()) {
      setFormError("Paste an SMS alert or load the sample SMS first.");
      return;
    }
    if (!smsPreview?.parsed) {
      setFormError("Could not detect an INR / Rs. amount in that SMS text.");
      return;
    }
    await onMutate({ action: "parse_sms", smsText });
    setSuccessMsg(
      `Saved redacted SMS: ${smsPreview.parsed.merchant} (₹${smsPreview.parsed.amountInr}).`
    );
    setSmsText("");
    onComplete?.();
  };

  const handleCsvSubmit = async () => {
    setFormError(null);
    setSuccessMsg(null);
    if (csvValidCount === 0) {
      setFormError("Add at least one valid CSV row in `merchant, amount_inr` format.");
      return;
    }
    await onMutate({ action: "import_csv", csvText });
    setSuccessMsg(`Imported ${csvValidCount} CSV expense row${csvValidCount === 1 ? "" : "s"}.`);
    onComplete?.();
  };

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setFormError(null);
  };

  return (
    <div className="space-y-4">
      <div
        className="flex flex-wrap gap-1 rounded-lg bg-[var(--bg-muted)] p-1"
        role="tablist"
        aria-label="Expense input method"
      >
        {(
          [
            ["manual", "Manual", Plus],
            ["sms", "Paste SMS", MessageSquareText],
            ["csv", "CSV Import", FileSpreadsheet],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => {
              setTab(id);
              setFormError(null);
              setSuccessMsg(null);
            }}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors ${
              tab === id
                ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {tab === "manual" && (
        <form onSubmit={handleManualSubmit} noValidate className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="coach-merchant"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Merchant
            </label>
            <input
              id="coach-merchant"
              required
              placeholder="e.g., NM Canteen"
              value={merchant}
              onChange={(e) => {
                setMerchant(e.target.value);
                setFormError(null);
              }}
              className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="coach-amount"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Amount (₹)
            </label>
            <input
              id="coach-amount"
              required
              type="number"
              min="1"
              step="0.01"
              placeholder="85"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setFormError(null);
              }}
              className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="coach-category"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Category
            </label>
            <select
              id="coach-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm"
            >
              <option value="auto">Auto-categorize</option>
              {COACH_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {COACH_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-60 sm:col-span-4"
          >
            <Wallet className="h-4 w-4" aria-hidden="true" />
            {isSubmitting ? "Saving..." : "Save Expense"}
          </button>
        </form>
      )}

      {tab === "sms" && (
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-xs text-[var(--text-secondary)]">
            <Lock
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-[#34D399]"
              aria-hidden="true"
            />
            <span>
              <strong className="font-semibold text-[var(--text-primary)]">
                Account numbers &amp; balances redacted before storage — no automatic bank access.
              </strong>{" "}
              Only merchant, amount, and redacted summary are stored locally.
            </span>
          </div>

          <div>
            <label
              htmlFor="coach-sms-text"
              className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
            >
              Bank or UPI SMS alert text
            </label>
            <textarea
              id="coach-sms-text"
              rows={3}
              placeholder="Paste a bank or UPI debit SMS alert here..."
              value={smsText}
              onChange={(e) => {
                setSmsText(e.target.value);
                setFormError(null);
              }}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-xs leading-relaxed"
            />
          </div>

          {smsPreview && (
            <div className="rounded-lg border border-emerald-600/25 bg-emerald-500/10 p-3.5 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-emerald-800 dark:text-[#34D399]">
                  Redaction Preview (what gets stored)
                </span>
                {smsPreview.parsed ? (
                  <span className="rounded bg-[var(--bg-card)] px-2 py-0.5 font-semibold tabular-nums text-[var(--text-primary)]">
                    {smsPreview.parsed.merchant} · ₹{smsPreview.parsed.amountInr.toFixed(0)}
                  </span>
                ) : (
                  <span className="text-amber-700 dark:text-[#FBBF24]">
                    Waiting for an INR / Rs. amount...
                  </span>
                )}
              </div>
              <p className="rounded bg-[var(--bg-card)] p-2.5 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
                {smsPreview.redacted}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSmsText(SAMPLE_SMS);
                setFormError(null);
              }}
              className="inline-flex min-h-11 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3.5 text-xs font-semibold hover:bg-[var(--bg-muted)]"
            >
              Use Sample SMS
            </button>
            <button
              type="button"
              disabled={isSubmitting || !smsText.trim()}
              onClick={handleSmsSubmit}
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting ? "Parsing..." : "Parse & Redact SMS"}
            </button>
          </div>
        </div>
      )}

      {tab === "csv" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--text-secondary)]">
              Format:{" "}
              <code className="rounded bg-[var(--bg-muted)] px-1.5 py-0.5">
                merchant, amount_inr, optional_category
              </code>
            </p>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs font-semibold hover:bg-[var(--bg-muted)]">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Upload .CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileUpload}
                className="sr-only"
              />
            </label>
          </div>

          <textarea
            rows={4}
            aria-label="CSV expense rows"
            value={csvText}
            onChange={(e) => {
              setCsvText(e.target.value);
              setFormError(null);
            }}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 font-mono text-xs leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
              {csvValidCount} valid row{csvValidCount === 1 ? "" : "s"} detected
            </span>
            <button
              type="button"
              disabled={isSubmitting || csvValidCount === 0}
              onClick={handleCsvSubmit}
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting ? "Importing..." : `Import ${csvValidCount} CSV Rows`}
            </button>
          </div>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-600/25 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:text-[#FB7185]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-lg border border-emerald-600/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:text-[#34D399]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}
    </div>
  );
}

interface QuickAddDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isSubmitting: boolean;
  onMutate: (payload: Record<string, unknown>) => Promise<void>;
}

export function QuickAddDrawer({
  open,
  onOpenChange,
  isSubmitting,
  onMutate,
}: QuickAddDrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-h-[88dvh] max-w-lg -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-[var(--shadow-popover)] focus:outline-none">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="font-display text-lg font-semibold">
                Quick-Add Expense
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Manual entry, redacted SMS paste, or CSV import — zero automatic bank access.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close quick-add drawer"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>
          <ExpenseEntryForm
            isSubmitting={isSubmitting}
            onMutate={onMutate}
            onComplete={() => onOpenChange(false)}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
