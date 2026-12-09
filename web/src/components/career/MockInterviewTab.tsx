"use client";

import { useMutation } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  FlaskConical,
  History,
  Info,
  Loader2,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Card, CardContent, StatusPill } from "@/components/shared";

export type InterviewType = "Technical" | "Behavioral" | "Product";

export interface InterviewResponse {
  data: {
    clarityScore: number;
    starStructureScore: number;
    roleRelevanceScore: number;
    strengths: string[];
    improvements: string[];
    sampleBetterOpening: string;
  };
  sourceMode: string;
  disclosure: string;
}

export interface SavedInterview {
  id: number;
  role: string;
  qa: { question?: string; answer?: string };
  rubric: { clarityScore?: number; starStructureScore?: number; roleRelevanceScore?: number };
  sourceMode: string;
  createdAt: string;
}

interface MockInterviewTabProps {
  role: string;
  onRoleChange: (role: string) => void;
  roleQuestions: Record<string, Record<InterviewType, string[]>>;
  recentInterviews: SavedInterview[];
  onInterviewSaved?: () => void;
}

type MicState = "idle" | "listening" | "unsupported" | "error";

const INTERVIEW_TYPES: InterviewType[] = ["Technical", "Behavioral", "Product"];

export function MockInterviewTab({
  role,
  onRoleChange,
  roleQuestions,
  recentInterviews,
  onInterviewSaved,
}: MockInterviewTabProps) {
  const [interviewType, setInterviewType] = useState<InterviewType>("Technical");
  const [qIndex, setQIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [micState, setMicState] = useState<MicState>("idle");
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [interviewResult, setInterviewResult] = useState<InterviewResponse | null>(null);
  const [completedQuestions, setCompletedQuestions] = useState<Record<string, number[]>>({});

  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const questions =
    roleQuestions[role]?.[interviewType] ??
    Object.values(roleQuestions)[0]?.[interviewType] ??
    [];

  const sessionKey = `${role}::${interviewType}`;

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const interviewMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/career", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "interview",
          role: `${role} (${interviewType})`,
          question: questions[qIndex],
          answer,
        }),
      });
      if (!res.ok) {
        throw new Error("Could not evaluate interview answer. Please try again.");
      }
      return res.json() as Promise<InterviewResponse>;
    },
    onSuccess: (res) => {
      setValidationError(null);
      setInterviewResult(res);
      setCompletedQuestions((prev) => {
        const list = prev[sessionKey] ?? [];
        return list.includes(qIndex) ? prev : { ...prev, [sessionKey]: [...list, qIndex] };
      });
      onInterviewSaved?.();
    },
  });

  const toggleVoice = () => {
    if (micState === "listening" && recognitionRef.current) {
      recognitionRef.current.stop();
      setMicState("idle");
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicState("unsupported");
      setSpeechError(
        "Web Speech API is unavailable in this browser — typed-answer fallback is active below."
      );
      textareaRef.current?.focus();
      return;
    }

    setSpeechError(null);
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        setAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setSpeechError("Microphone permission denied or unavailable — typed-answer fallback is active.");
      setMicState("error");
      textareaRef.current?.focus();
    };
    rec.onend = () => {
      setMicState((prev) => (prev === "listening" ? "idle" : prev));
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setMicState("listening");
    } catch {
      setSpeechError("Could not start microphone — use the typed-answer fallback below.");
      setMicState("error");
      textareaRef.current?.focus();
    }
  };

  const handleEvaluate = () => {
    if (answer.trim().length < 3) {
      setValidationError("Type or dictate at least a short sentence (3+ characters) to evaluate.");
      return;
    }
    setValidationError(null);
    interviewMutation.mutate();
  };

  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  const doneForSession = completedQuestions[sessionKey] ?? [];
  const isDemoFallback = !interviewResult || interviewResult.sourceMode === "demo_fallback";

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                5-Question Mock Interview
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Select role and interview round, then record via mic or type a STAR-structured
                response.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="interview-role-select" className="sr-only">
                Target role
              </label>
              <select
                id="interview-role-select"
                value={role}
                onChange={(e) => {
                  onRoleChange(e.target.value);
                  setQIndex(0);
                  setInterviewResult(null);
                  setValidationError(null);
                }}
                className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs font-medium text-[var(--text-primary)]"
              >
                {Object.keys(roleQuestions).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <div
                role="group"
                aria-label="Interview type"
                className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-1"
              >
                {INTERVIEW_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={interviewType === type}
                    onClick={() => {
                      setInterviewType(type);
                      setQIndex(0);
                      setInterviewResult(null);
                      setValidationError(null);
                    }}
                    className={`min-h-9 rounded-md px-2.5 text-xs font-medium transition ${
                      interviewType === type
                        ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-subtle)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Demo fallback & Cloud speech disclosures */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-[#fbbf24]">
              <Cloud className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <strong className="font-semibold">Mic &amp; Cloud Speech Disclosure:</strong>{" "}
                Browser Web Speech API requests microphone permission and may route audio to cloud
                speech servers. Typed answers below send zero audio.
              </div>
            </div>

            {isDemoFallback && (
              <div className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-secondary)]">
                <FlaskConical
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-bg)]"
                  aria-hidden="true"
                />
                <div>
                  <strong className="font-semibold text-[var(--text-primary)]">
                    Demo Mode Evaluation:
                  </strong>{" "}
                  When a live Gemini API key is unconfigured, answers are scored via deterministic
                  local heuristics.
                </div>
              </div>
            )}
          </div>

          {/* Question Stepper */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusPill status="career" label={interviewType} />
                <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                  Question {qIndex + 1} of {questions.length}
                </span>
              </div>
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Interview questions"
              >
                {questions.map((_, idx) => {
                  const isActive = idx === qIndex;
                  const isDone = doneForSession.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Question ${idx + 1}${isDone ? ", evaluated" : ""}`}
                      aria-current={isActive ? "step" : undefined}
                      onClick={() => {
                        setQIndex(idx);
                        setInterviewResult(null);
                      }}
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition ${
                        isActive
                          ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                          : isDone
                            ? "border border-emerald-600/30 bg-emerald-500/15 text-emerald-700 dark:text-[#34d399]"
                            : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {isDone && !isActive ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        idx + 1
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="font-display text-base font-semibold leading-snug text-[var(--text-primary)]">
              {questions[qIndex]}
            </p>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                disabled={qIndex === 0}
                onClick={() => {
                  setQIndex((q) => Math.max(0, q - 1));
                  setInterviewResult(null);
                }}
                className="inline-flex min-h-9 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                disabled={qIndex === questions.length - 1}
                onClick={() => {
                  setQIndex((q) => Math.min(questions.length - 1, q + 1));
                  setInterviewResult(null);
                }}
                className="inline-flex min-h-9 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Mic status indicator + Answer Input */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="mock-interview-answer"
                className="text-xs font-medium text-[var(--text-primary)]"
              >
                Your Response (Voice Dictation or Text Fallback)
              </label>
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                  micState === "listening"
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-[#fb7185]"
                    : micState === "unsupported" || micState === "error"
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-[#fbbf24]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]"
                }`}
                aria-live="polite"
              >
                <Radio className="h-3 w-3" aria-hidden="true" />
                {micState === "listening"
                  ? "Mic active (en-IN) — listening"
                  : micState === "unsupported"
                    ? "Speech API unsupported — text mode"
                    : micState === "error"
                      ? "Mic unavailable — text mode"
                      : "Mic idle — text or voice ready"}
              </span>
            </div>

            <textarea
              ref={textareaRef}
              id="mock-interview-answer"
              rows={4}
              placeholder="Use Voice Answer or type your Situation, Task, Action, and Result (STAR) response..."
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                if (validationError) setValidationError(null);
              }}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
            />

            <div className="flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
              <span>Structure tip: Situation &rarr; Task &rarr; Action &rarr; Result (25-80 words).</span>
              <span className="tabular-nums font-medium">{wordCount} words</span>
            </div>
          </div>

          {speechError && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-[#fbbf24]"
            >
              <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{speechError}</span>
            </div>
          )}

          {(validationError || interviewMutation.isError) && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-[#fb7185]"
            >
              <span className="flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {validationError ??
                  (interviewMutation.error as Error)?.message ??
                  "Evaluation failed."}
              </span>
              {interviewMutation.isError && (
                <button
                  type="button"
                  onClick={handleEvaluate}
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
              onClick={toggleVoice}
              aria-pressed={micState === "listening"}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition ${
                micState === "listening"
                  ? "border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-[#fb7185]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {micState === "listening" ? (
                <>
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                  Stop Mic
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
                  Voice Answer
                </>
              )}
            </button>

            <button
              type="button"
              disabled={interviewMutation.isPending}
              aria-busy={interviewMutation.isPending}
              onClick={handleEvaluate}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-95 disabled:opacity-60"
            >
              {interviewMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              {interviewMutation.isPending ? "Evaluating..." : "Evaluate Answer"}
            </button>
          </div>

          {interviewResult && (
            <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
              <div className="grid gap-3 sm:grid-cols-3">
                {(
                  [
                    ["Clarity", interviewResult.data.clarityScore],
                    ["Answer Structure (STAR)", interviewResult.data.starStructureScore],
                    ["Role Relevance", interviewResult.data.roleRelevanceScore],
                  ] as const
                ).map(([label, score]) => (
                  <div
                    key={label}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">{label}</span>
                      <span className="font-display text-base font-bold tabular-nums text-[var(--text-primary)]">
                        {score}/10
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent-bg)]"
                        style={{ width: `${Math.max(0, Math.min(100, score * 10))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-2 text-xs">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <h3 className="font-semibold text-emerald-700 dark:text-[#34d399]">Strengths</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-4 leading-relaxed text-[var(--text-secondary)]">
                    {interviewResult.data.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <h3 className="font-semibold text-amber-800 dark:text-[#fbbf24]">
                    Improvement Suggestions
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-4 leading-relaxed text-[var(--text-secondary)]">
                    {interviewResult.data.improvements.map((imp, idx) => (
                      <li key={idx}>{imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs">
                <div className="font-semibold text-[var(--text-primary)]">
                  Sample Stronger Opening
                </div>
                <p className="mt-1 italic text-[var(--text-secondary)]">
                  &ldquo;{interviewResult.data.sampleBetterOpening}&rdquo;
                </p>
              </div>

              <p className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-[#fbbf24]">
                <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  AI feedback may be imperfect — use this rubric for practice only.{" "}
                  {interviewResult.disclosure}
                </span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {recentInterviews.length > 0 && (
        <Card>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Recent Practice Evaluations
              </h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {recentInterviews.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--text-primary)]">{item.role}</span>
                    <span className="tabular-nums text-[11px] font-semibold text-[var(--accent-bg)]">
                      Clarity {item.rubric.clarityScore ?? "—"}/10 · STAR{" "}
                      {item.rubric.starStructureScore ?? "—"}/10
                    </span>
                  </div>
                  <p className="line-clamp-2 text-[var(--text-secondary)]">
                    {item.qa.question ?? "Practice question"}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
