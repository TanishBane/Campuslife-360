"use client";

import { useMutation } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Wand2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Card, CardContent, StatusPill } from "@/components/shared";

export interface RewriteResponse {
  data: {
    originalBullet: string;
    improvedBullet: string;
    rationale: string;
    groundedInSource: boolean;
  };
  sourceMode: string;
  disclosure: string;
}

interface BulletRewriterTabProps {
  resumeText: string;
  jobDescription: string;
  initialBullet?: string | null;
}

export function BulletRewriterTab({
  resumeText,
  jobDescription,
  initialBullet,
}: BulletRewriterTabProps) {
  const [bullet, setBullet] = useState(
    initialBullet ??
      "Worked on Campus Attendance Forecast Tool in TypeScript with Vitest coverage."
  );
  const [rewriteResult, setRewriteResult] = useState<RewriteResponse | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialBullet) {
      setBullet(initialBullet);
      setValidationError(null);
    }
  }, [initialBullet]);

  const extractedBullets = resumeText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("-") || line.startsWith("•"))
    .map((line) => line.replace(/^[-•]\s*/, "").trim())
    .filter((line) => line.length >= 10)
    .slice(0, 4);

  const rewriteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/career", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rewrite",
          bullet,
          jobDescription,
          sourceResumeText: resumeText,
        }),
      });
      if (!res.ok) {
        throw new Error("Could not rewrite bullet. Ensure resume and JD text are filled in.");
      }
      return res.json() as Promise<RewriteResponse>;
    },
    onSuccess: (res) => {
      setValidationError(null);
      setRewriteResult(res);
    },
  });

  const handleRewrite = () => {
    if (bullet.trim().length < 5) {
      setValidationError("Enter a bullet point of at least 5 characters.");
      return;
    }
    if (resumeText.trim().length < 5 || jobDescription.trim().length < 5) {
      setValidationError(
        "Resume text and Target Job Description in the ATS tab are required for source grounding."
      );
      return;
    }
    setValidationError(null);
    rewriteMutation.mutate();
  };

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Card>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Source-Grounded Bullet Rewriter
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Strengthens action verbs and JD alignment while enforcing our honesty rule: measurable
              metrics appear ONLY if present in your source resume.
            </p>
          </div>

          <StatusPill status="safe" label="No fabricated metrics" />
        </div>

        {extractedBullets.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-tertiary)]">
              Select a bullet from your resume
            </div>
            <div className="flex flex-wrap gap-2">
              {extractedBullets.map((b, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setBullet(b);
                    setValidationError(null);
                  }}
                  className="min-h-9 max-w-full truncate rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-left text-xs text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="bullet-rewriter-input"
            className="block text-xs font-medium text-[var(--text-primary)]"
          >
            Original Resume Bullet
          </label>
          <textarea
            id="bullet-rewriter-input"
            rows={3}
            value={bullet}
            onChange={(e) => {
              setBullet(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="e.g. Built student attendance prototype using TypeScript..."
            className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
          />
        </div>

        {(validationError || rewriteMutation.isError) && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-[#fb7185]"
          >
            <span className="flex items-center gap-2 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {validationError ?? (rewriteMutation.error as Error)?.message ?? "Rewrite failed."}
            </span>
            {rewriteMutation.isError && (
              <button
                type="button"
                onClick={handleRewrite}
                className="inline-flex min-h-9 items-center gap-1 rounded-md border border-rose-500/40 px-2.5 font-semibold hover:bg-rose-500/15"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={rewriteMutation.isPending}
          aria-busy={rewriteMutation.isPending}
          onClick={handleRewrite}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-95 disabled:opacity-60"
        >
          {rewriteMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Wand2 className="h-4 w-4" aria-hidden="true" />
          )}
          {rewriteMutation.isPending ? "Rewriting..." : "Rewrite Bullet"}
        </button>

        {rewriteResult ? (
          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                  <span>Before — Original</span>
                  <span className="rounded-md bg-[var(--bg-muted)] px-2 py-0.5 text-[10px] uppercase tracking-wider">
                    Source
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {rewriteResult.data.originalBullet}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/[0.04] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-[#34d399]">
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    After — Grounded Rewrite
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:text-[#34d399]">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      {rewriteResult.data.groundedInSource ? "Source verified" : "Needs review"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(rewriteResult.data.improvedBullet)}
                      aria-label="Copy rewritten bullet"
                      className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p className="text-sm font-medium leading-relaxed text-[var(--text-primary)]">
                  {rewriteResult.data.improvedBullet}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs space-y-1.5">
              <div>
                <strong className="text-[var(--text-primary)]">Rationale:</strong>{" "}
                <span className="text-[var(--text-secondary)]">{rewriteResult.data.rationale}</span>
              </div>
              <p className="text-[11px] text-amber-700 dark:text-[#fbbf24]">
                {rewriteResult.disclosure}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-6 text-center">
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Side-by-side Before / After diff appears here
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Click &ldquo;Rewrite Bullet&rdquo; to inspect phrasing grounded strictly in your
              resume text.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
