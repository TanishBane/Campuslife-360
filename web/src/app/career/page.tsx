"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { FileUp, Info, Mic, MicOff, Sparkles, Wand2 } from "lucide-react";
import { useRef, useState } from "react";
import { DemoDataBadge } from "@/components/shared/Badges";
import type { AtsScoreOutput } from "@/db/repositories/career.repo";

const SAMPLE_RESUME = `Aarav Mehta
Education: B.Sc. Artificial Intelligence & Data Analytics, NM College, Mumbai (2024-2027)
Skills: Python, SQL, Pandas, Scikit-learn, React, TypeScript, Git
Projects:
- Built Mumbai Transit Delay Predictor using Python and scikit-learn on 12,000 synthetic rows.
- Worked on Campus Attendance Forecast Tool in TypeScript with Vitest coverage.
Experience:
- Led 4-member SVKM hackathon team for student budget prototype.`;

const SAMPLE_JD = `Data Analyst Intern - Mumbai
Looking for an undergraduate intern with strong Python, SQL, Pandas, Excel, and Power BI skills to build cohort dashboards, clean CSV datasets, and present weekly insights.`;

const ROLE_QUESTIONS: Record<string, string[]> = {
  "Data Analyst Intern": [
    "Tell me about a dataset you cleaned or analyzed recently and what issue you found.",
    "How would you explain a sudden 15% drop in weekly active users to a non-technical team?",
    "When do you choose SQL aggregations vs. Pandas in Python?",
    "Describe a project where you had to validate data quality before building a chart.",
    "Why are you interested in a Data Analytics internship right now?",
  ],
  "Frontend React Intern": [
    "Walk me through how you structure reusable components in React and TypeScript.",
    "How do you prevent layout shift and keep a mobile web app fast on 360px screens?",
    "Tell me about a tricky UI state bug you debugged.",
    "How do you ensure keyboard accessibility and contrast in your components?",
    "What excites you about building student-facing web apps?",
  ],
  "ML Engineering Intern": [
    "Why might you choose TF-IDF + Logistic Regression over a large neural model for a student app?",
    "Tell me about a machine learning project you built and how you evaluated it.",
    "How do you prevent data leakage between training and test splits?",
    "Describe a time an AI output was wrong and how you added guardrails.",
    "What part of applied ML do you want to learn most during this internship?",
  ],
};

interface RewriteResponse {
  data: {
    originalBullet: string;
    improvedBullet: string;
    rationale: string;
    groundedInSource: boolean;
  };
  sourceMode: string;
  disclosure: string;
}

interface InterviewResponse {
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

export default function CareerPage() {
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME);
  const [jobDescription, setJobDescription] = useState(SAMPLE_JD);
  const [atsResult, setAtsResult] = useState<AtsScoreOutput | null>(null);
  const [atsSource, setAtsSource] = useState<string | null>(null);

  const [bullet, setBullet] = useState(
    "Worked on Campus Attendance Forecast Tool in TypeScript with Vitest coverage."
  );
  const [rewriteResult, setRewriteResult] = useState<RewriteResponse | null>(null);

  const [role, setRole] = useState<string>("Data Analyst Intern");
  const [qIndex, setQIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [interviewResult, setInterviewResult] = useState<InterviewResponse | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useQuery({
    queryKey: ["career-overview"],
    queryFn: async () => {
      const res = await fetch("/api/career");
      if (!res.ok) throw new Error("Failed to load career");
      return res.json();
    },
  });

  const atsMutation = useMutation({
    mutationFn: async (file?: File) => {
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("jobDescription", jobDescription);
        fd.append("jdTitle", role);
        const res = await fetch("/api/career", { method: "POST", body: fd });
        if (!res.ok) throw new Error("ATS file check failed");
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
      if (!res.ok) throw new Error("ATS check failed");
      return res.json() as Promise<{ ats: AtsScoreOutput; sourceMode: string }>;
    },
    onSuccess: (res) => {
      setAtsResult(res.ats);
      setAtsSource(res.sourceMode);
      if (res.ats.extracted_text) {
        setResumeText(res.ats.extracted_text);
      }
    },
  });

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
      if (!res.ok) throw new Error("Rewrite failed");
      return res.json() as Promise<RewriteResponse>;
    },
    onSuccess: (res) => setRewriteResult(res),
  });

  const interviewMutation = useMutation({
    mutationFn: async () => {
      const questions = ROLE_QUESTIONS[role] ?? ROLE_QUESTIONS["Data Analyst Intern"];
      const res = await fetch("/api/career", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "interview",
          role,
          question: questions[qIndex],
          answer,
        }),
      });
      if (!res.ok) throw new Error("Interview eval failed");
      return res.json() as Promise<InterviewResponse>;
    },
    onSuccess: (res) => setInterviewResult(res),
  });

  const toggleVoice = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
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
      setSpeechError("Web Speech API not supported in this browser — type your answer below.");
      return;
    }
    setSpeechError(null);
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript ?? "";
      setAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => {
      setSpeechError("Microphone unavailable — typed-answer mode is ready below.");
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  const questions = ROLE_QUESTIONS[role] ?? ROLE_QUESTIONS["Data Analyst Intern"];

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center gap-2">
          <DemoDataBadge />
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
            <Info className="h-3 w-3" aria-hidden="true" />
            AI feedback may be imperfect — always verify claims against your resume
          </span>
        </div>
        <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          AI Career Lab
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          ATS-style keyword &amp; TF-IDF relevance breakdown, source-grounded bullet rewriter, and
          5-question mock interviews.
        </p>
      </section>

      {/* 1. Resume + JD ATS Scorer */}
      <section className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">1. Resume vs. Target JD (ATS Breakdown)</h2>
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 text-xs font-semibold hover:bg-[var(--bg-muted)]">
            <FileUp className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
            Upload PDF / DOCX
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) atsMutation.mutate(f);
              }}
            />
          </label>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Resume Text
            <textarea
              rows={6}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-xs text-[var(--text-primary)]"
            />
          </label>
          <label className="block text-xs font-medium text-[var(--text-secondary)]">
            Target Job Description
            <textarea
              rows={6}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-xs text-[var(--text-primary)]"
            />
          </label>
        </div>

        <button
          type="button"
          disabled={atsMutation.isPending}
          onClick={() => atsMutation.mutate(undefined)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-bg)] px-5 py-2 text-sm font-semibold text-[var(--accent-fg)]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          {atsMutation.isPending ? "Scoring..." : "Analyze ATS Match"}
        </button>

        {atsResult && (
          <div className="mt-4 grid gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 md:grid-cols-4">
            <div>
              <div className="text-xs text-[var(--text-secondary)]">Overall ATS Score</div>
              <div className="font-display text-4xl font-bold tabular-nums text-[var(--accent-bg)]">
                {atsResult.overall_score}%
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                Engine: {atsSource ?? "ai_service"}
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <div>Keywords: <strong className="tabular-nums">{atsResult.keywords_score}%</strong></div>
              <div>Structure: <strong className="tabular-nums">{atsResult.structure_score}%</strong></div>
              <div>Relevance: <strong className="tabular-nums">{atsResult.relevance_score}%</strong></div>
            </div>
            <div className="md:col-span-2 space-y-2">
              <div className="text-xs font-semibold">Missing Keywords</div>
              <div className="flex flex-wrap gap-1.5">
                {atsResult.missing_keywords.length === 0 ? (
                  <span className="text-xs text-emerald-500">All major JD keywords matched!</span>
                ) : (
                  atsResult.missing_keywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 dark:text-[#fb7185]"
                    >
                      {kw}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Bullet Rewriter & 3. Mock Interview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass-card min-w-0 rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">2. Resume Bullet Rewriter</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Strengthens phrasing while enforcing our honesty rule: measurable impact is included ONLY
            if supported by your source resume.
          </p>
          <textarea
            rows={3}
            aria-label="Resume bullet to rewrite"
            value={bullet}
            onChange={(e) => setBullet(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-xs"
          />
          <button
            type="button"
            disabled={rewriteMutation.isPending}
            onClick={() => rewriteMutation.mutate()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-bg)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)]"
          >
            <Wand2 className="h-4 w-4" aria-hidden="true" />
            Rewrite Bullet
          </button>

          {rewriteResult && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 text-xs space-y-2">
              <div className="font-semibold text-[var(--accent-bg)]">Suggested Rewrite</div>
              <p className="text-sm font-medium">{rewriteResult.data.improvedBullet}</p>
              <p className="text-[var(--text-secondary)]">{rewriteResult.data.rationale}</p>
              <p className="text-[11px] text-amber-600 dark:text-amber-300">
                {rewriteResult.disclosure}
              </p>
            </div>
          )}
        </section>

        <section className="glass-card min-w-0 rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">3. 5-Question Mock Interview</h2>
            <select
              aria-label="Interview role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setQIndex(0);
                setInterviewResult(null);
              }}
              className="min-h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs"
            >
              {Object.keys(ROLE_QUESTIONS).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl bg-[var(--bg-muted)]/60 p-3.5 text-xs">
            <div className="flex items-center justify-between font-semibold text-[var(--text-secondary)]">
              <span>
                Question {qIndex + 1} of {questions.length}
              </span>
              <div className="flex gap-1.5">
                {questions.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setQIndex(idx);
                      setInterviewResult(null);
                    }}
                    className={`h-6 w-6 rounded-md text-[11px] font-bold ${
                      idx === qIndex
                        ? "bg-[var(--accent-bg)] text-[var(--accent-fg)]"
                        : "bg-[var(--bg-card)]"
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
              {questions[qIndex]}
            </p>
          </div>

          <p className="text-[11px] text-[var(--text-secondary)]">
            <strong>Speech privacy note:</strong> Browser voice recognition may route audio through
            cloud speech services. Typed answers below work without sending audio.
          </p>

          <textarea
            rows={3}
            aria-label="Your interview answer"
            placeholder="Speak via mic or type your STAR-structured answer..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 text-xs"
          />

          {speechError && <p className="text-xs text-amber-500">{speechError}</p>}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleVoice}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 text-xs font-semibold"
            >
              {listening ? (
                <>
                  <MicOff className="h-4 w-4 text-rose-500" aria-hidden="true" />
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
              disabled={interviewMutation.isPending || answer.trim().length < 3}
              onClick={() => interviewMutation.mutate()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
            >
              Evaluate Answer
            </button>
          </div>

          {interviewResult && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 text-xs space-y-2">
              <div className="flex flex-wrap gap-3 font-semibold tabular-nums">
                <span>Clarity: {interviewResult.data.clarityScore}/10</span>
                <span>STAR: {interviewResult.data.starStructureScore}/10</span>
                <span>Relevance: {interviewResult.data.roleRelevanceScore}/10</span>
              </div>
              <p className="text-[var(--text-secondary)]">
                <strong>Tip:</strong> {interviewResult.data.improvements[0]}
              </p>
              <p className="text-[11px] text-amber-600 dark:text-amber-300">
                {interviewResult.disclosure}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
