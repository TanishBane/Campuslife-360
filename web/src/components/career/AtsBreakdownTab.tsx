"use client";

import { useMutation } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  FileUp,
  History,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, StatusPill } from "@/components/shared";
import type { AtsScoreOutput } from "@/db/repositories/career.repo";
import { AtsScoreRing } from "./AtsScoreRing";

export interface SavedAnalysis {
  id: number;
  jdTitle: string;
  atsScore: number;
  breakdown: {
    keywords?: number;
    structure?: number;
    relevance?: number;
    matchedKeywords?: string[];
  };
  missingKeywords: string[];
  sourceMode: string;
  createdAt: string;
}

interface AtsBreakdownTabProps {
  role: string;
  onRoleChange: (role: string) => void;
  roles: string[];
  resumeText: string;
  onResumeTextChange: (text: string) => void;
  jobDescription: string;
  onJobDescriptionChange: (text: string) => void;
  atsResult: AtsScoreOutput | null;
  atsSource: string | null;
  onAtsSuccess: (ats: AtsScoreOutput, sourceMode: string) => void;
  onSendBulletToRewriter: (bullet: string) => void;
  recentAnalyses: SavedAnalysis[];
  overviewLoading: boolean;
  overviewError: boolean;
  onRetryOverview: () => void;
}

function buildDiagnostics(ats: AtsScoreOutput, resumeText: string) {
  const weaknesses: string[] = [];
  const opportunities: string[] = [];

  if (ats.missing_keywords.length > 0) {
    weaknesses.push(
      `${ats.missing_keywords.length} target JD keywords are absent (${ats.missing_keywords
        .slice(0, 4)
        .join(", ")}).`
    );
    opportunities.push(
      `Incorporate genuine experience with ${ats.missing_keywords
        .slice(0, 3)
        .join(", ")} into project bullets if you have used them.`
    );
  }
  if (ats.structure_score < 75) {
    weaknesses.push(
      `Structure score is ${Math.round(ats.structure_score)}% — sections or bullet depth appear sparse.`
    );
    opportunities.push(
      "Organize clearly into Education, Skills, Projects, and Experience with concise 1-2 line bullets."
    );
  }
  if (ats.relevance_score < 75) {
    weaknesses.push(
      `Role relevance is ${Math.round(ats.relevance_score)}% — phrasing does not closely mirror JD duties.`
    );
    opportunities.push(
      "Align action verbs and technical nouns with the JD using the source-grounded Bullet Rewriter."
    );
  }

  const weakBullets = resumeText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("-") || line.startsWith("•"))
    .map((line) => line.replace(/^[-•]\s*/, "").trim())
    .filter((line) => /^(worked on|helped|assisted|made|did)\b/i.test(line) || line.length < 45);

  if (weakBullets.length > 0) {
    weaknesses.push(
      `Detected ${weakBullets.length} passive or brief resume bullet(s) that could use stronger action framing.`
    );
  }

  if (weaknesses.length === 0) {
    weaknesses.push("No major structural or keyword gaps detected against this JD.");
  }
  if (opportunities.length === 0) {
    opportunities.push(
      "Polish your top project bullet in the Bullet Rewriter to sharpen clarity without adding unverified numbers."
    );
  }

  return { weaknesses, opportunities, weakBullets: weakBullets.slice(0, 3) };
}

export function AtsBreakdownTab({
  role,
  onRoleChange,
  roles,
  resumeText,
  onResumeTextChange,
  jobDescription,
  onJobDescriptionChange,
  atsResult,
  atsSource,
  onAtsSuccess,
  onSendBulletToRewriter,
  recentAnalyses,
  overviewLoading,
  overviewError,
  onRetryOverview,
}: AtsBreakdownTabProps) {
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copiedKw, setCopiedKw] = useState<string | null>(null);

  const atsMutation = useMutation({
    mutationFn: async (file?: File) => {
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("jobDescription", jobDescription);
        fd.append("jdTitle", role);
        const res = await fetch("/api/career", { method: "POST", body: fd });
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          throw new Error(
            typeof err?.error === "string"
              ? err.error
              : "Could not score the uploaded file. Ensure the JD has at least 10 characters."
          );
        }
        return res.json() as Promise<{ ats: AtsScoreOutput; sourceMode: string }>;
      }
      const res = await fetch("/api/career", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ats",
          jdTitle: role,
          resumeText,
          jobDescription,
        }),
      });
      if (!res.ok) {
        throw new Error("ATS scoring failed. Check that both resume and JD have at least 10 characters.");
      }
      return res.json() as Promise<{ ats: AtsScoreOutput; sourceMode: string }>;
    },
    onSuccess: (res) => {
      setValidationError(null);
      onAtsSuccess(res.ats, res.sourceMode);
    },
  });

  const handleAnalyzeClick = () => {
    if (resumeText.trim().length < 10) {
      setValidationError("Please enter at least 10 characters of resume text before analyzing.");
      return;
    }
    if (jobDescription.trim().length < 10) {
      setValidationError("Please enter at least 10 characters in the Target Job Description.");
      return;
    }
    setValidationError(null);
    atsMutation.mutate(undefined);
  };

  const handleCopyKeyword = (kw: string) => {
    navigator.clipboard?.writeText(kw);
    setCopiedKw(kw);
    setTimeout(() => setCopiedKw((prev) => (prev === kw ? null : prev)), 1500);
  };

  const diagnostics = atsResult ? buildDiagnostics(atsResult, resumeText) : null;

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Resume vs. Target Job Description
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Upload a PDF/DOCX or edit text to evaluate keyword coverage, structure, and TF-IDF
                relevance.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="ats-role-select">
                Target internship role
              </label>
              <select
                id="ats-role-select"
                value={role}
                onChange={(e) => onRoleChange(e.target.value)}
                className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs font-medium text-[var(--text-primary)]"
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] focus-within:ring-2 focus-within:ring-[var(--ring-focus)]">
                <FileUp className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
                <span>{uploadedFileName ? "Replace File" : "Upload PDF / DOCX"}</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      if (jobDescription.trim().length < 10) {
                        setValidationError(
                          "Add a Target Job Description (10+ characters) before uploading a file."
                        );
                        return;
                      }
                      setUploadedFileName(f.name);
                      setValidationError(null);
                      atsMutation.mutate(f);
                    }
                  }}
                />
              </label>
            </div>
          </div>

          {uploadedFileName && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
              <FileText className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
              <span>
                File: <strong className="text-[var(--text-primary)]">{uploadedFileName}</strong>
              </span>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label
                htmlFor="career-resume-text"
                className="block text-xs font-medium text-[var(--text-primary)]"
              >
                Resume Content
              </label>
              <textarea
                id="career-resume-text"
                rows={7}
                value={resumeText}
                onChange={(e) => {
                  onResumeTextChange(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Paste your resume text or upload a PDF/DOCX above..."
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
              />
            </div>

            <div>
              <label
                htmlFor="career-jd-text"
                className="block text-xs font-medium text-[var(--text-primary)]"
              >
                Target Job Description
              </label>
              <textarea
                id="career-jd-text"
                rows={7}
                value={jobDescription}
                onChange={(e) => {
                  onJobDescriptionChange(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Paste the target internship job description..."
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
              />
            </div>
          </div>

          {(validationError || atsMutation.isError) && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-[#fb7185]"
            >
              <span className="flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {validationError ?? (atsMutation.error as Error)?.message ?? "ATS analysis failed."}
              </span>
              {atsMutation.isError && (
                <button
                  type="button"
                  onClick={handleAnalyzeClick}
                  className="inline-flex min-h-9 items-center gap-1 rounded-md border border-rose-500/40 px-2.5 font-semibold hover:bg-rose-500/15"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={atsMutation.isPending}
              aria-busy={atsMutation.isPending}
              onClick={handleAnalyzeClick}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-95 disabled:opacity-60"
            >
              {atsMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              {atsMutation.isPending ? "Analyzing ATS Match..." : "Analyze ATS Match"}
            </button>
            <span className="text-xs tabular-nums text-[var(--text-tertiary)]">
              {resumeText.trim().split(/\s+/).filter(Boolean).length} words in resume
            </span>
          </div>

          {atsResult && diagnostics ? (
            <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
              <div className="grid gap-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-5 lg:grid-cols-12">
                <div className="flex flex-col items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 lg:col-span-3">
                  <AtsScoreRing score={atsResult.overall_score} />
                  <div className="mt-2.5 text-[11px] text-[var(--text-secondary)]">
                    Engine:{" "}
                    <span className="font-medium text-[var(--text-primary)]">
                      {atsSource === "ai_service"
                        ? "AI Service (TF-IDF)"
                        : "Local Fallback Scorer"}
                    </span>
                  </div>
                </div>

                <div className="space-y-3.5 lg:col-span-4">
                  <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    Skill &amp; Structural Breakdown
                  </h3>
                  {(
                    [
                      ["Skill / Keyword Coverage", atsResult.keywords_score],
                      ["Resume Structure", atsResult.structure_score],
                      ["JD Relevance", atsResult.relevance_score],
                    ] as const
                  ).map(([label, val]) => (
                    <div key={label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-secondary)]">{label}</span>
                        <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                          {Math.round(val)}%
                        </span>
                      </div>
                      <div
                        className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]"
                        role="progressbar"
                        aria-label={label}
                        aria-valuenow={Math.round(val)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="h-full rounded-full bg-[var(--accent-bg)] transition-all duration-500"
                          style={{ width: `${Math.max(0, Math.min(100, val))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-4 lg:col-span-5">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      Missing Competencies ({atsResult.missing_keywords.length})
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {atsResult.missing_keywords.length === 0 ? (
                        <StatusPill status="safe" label="All key JD terms matched" />
                      ) : (
                        atsResult.missing_keywords.map((kw) => (
                          <button
                            key={kw}
                            type="button"
                            onClick={() => handleCopyKeyword(kw)}
                            title="Copy missing competency"
                            className="inline-flex min-h-8 items-center gap-1 rounded-md border border-rose-500/25 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-700 transition hover:bg-rose-500/15 dark:text-[#fb7185]"
                          >
                            <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>{kw}</span>
                            {copiedKw === kw ? (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Copy className="h-2.5 w-2.5 opacity-60" aria-hidden="true" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  {atsResult.matched_keywords.length > 0 && (
                    <div>
                      <h3 className="text-xs font-medium text-[var(--text-secondary)]">
                        Matched Competencies ({atsResult.matched_keywords.length})
                      </h3>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {atsResult.matched_keywords.map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-600/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:text-[#34d399]"
                          >
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Weaknesses & Improvement Opportunities */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <div className="text-xs font-semibold text-amber-800 dark:text-[#fbbf24]">
                    Resume Weaknesses
                  </div>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {diagnostics.weaknesses.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <Lightbulb className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                    Improvement Opportunities
                  </div>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {diagnostics.opportunities.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                  {diagnostics.weakBullets.length > 0 && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onSendBulletToRewriter(diagnostics.weakBullets[0])}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                      >
                        <span>Rewrite flagged bullet</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-6 text-center">
              <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Run an ATS check to see coverage, weaknesses, and bullet opportunities
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Select &ldquo;Analyze ATS Match&rdquo; or upload a PDF/DOCX file above.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent ATS History */}
      <Card>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Recent ATS Checks
              </h3>
            </div>
            {overviewError && (
              <button
                type="button"
                onClick={onRetryOverview}
                className="inline-flex min-h-9 items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 text-xs font-medium hover:bg-[var(--bg-muted)]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            )}
          </div>

          {overviewLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="skeleton-pulse h-16 rounded-lg bg-[var(--bg-muted)]" />
              ))}
            </div>
          ) : overviewError ? (
            <p className="text-xs text-rose-700 dark:text-[#fb7185]">
              Could not load saved ATS check history.
            </p>
          ) : recentAnalyses.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              No saved ATS analyses yet. Run your first check above to record it here.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recentAnalyses.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {item.jdTitle}
                    </span>
                    <span className="font-display text-sm font-bold tabular-nums text-[var(--accent-bg)]">
                      {item.atsScore}%
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[11px] text-[var(--text-secondary)]">
                    Missing: {item.missingKeywords.slice(0, 3).join(", ") || "None"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
