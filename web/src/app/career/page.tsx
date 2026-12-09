"use client";

import * as Tabs from "@radix-ui/react-tabs";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileSearch, Mic, Wand2 } from "lucide-react";
import { useState } from "react";
import { AtsBreakdownTab, type SavedAnalysis } from "@/components/career/AtsBreakdownTab";
import { BulletRewriterTab } from "@/components/career/BulletRewriterTab";
import {
  type InterviewType,
  MockInterviewTab,
  type SavedInterview,
} from "@/components/career/MockInterviewTab";
import { DemoDataBadge, SectionHeader, StatusPill } from "@/components/shared";
import type { AtsScoreOutput } from "@/db/repositories/career.repo";

const SAMPLE_RESUME = `Tanish Sharma
Education: B.Sc. Artificial Intelligence & Data Analytics, NM College, Mumbai (2024-2027)
Skills: Python, SQL, Pandas, Scikit-learn, React, TypeScript, Git
Projects:
- Built Mumbai Transit Delay Predictor using Python and scikit-learn on 12,000 synthetic rows.
- Worked on Campus Attendance Forecast Tool in TypeScript with Vitest coverage.
Experience:
- Led 4-member SVKM hackathon team for student budget prototype.`;

const SAMPLE_JD = `Data Analyst Intern - Mumbai
Looking for an undergraduate intern with strong Python, SQL, Pandas, Excel, and Power BI skills to build cohort dashboards, clean CSV datasets, and present weekly insights.`;

const ROLE_QUESTIONS: Record<string, Record<InterviewType, string[]>> = {
  "Data Analyst Intern": {
    Technical: [
      "When do you choose SQL aggregations vs. Pandas in Python?",
      "Describe how you validate data quality before building a cohort dashboard.",
      "How do you handle missing timestamps or duplicate rows in a 12k-row CSV?",
      "Explain the difference between INNER JOIN and LEFT JOIN in an internship funnel report.",
      "What metrics would you track for weekly active student engagement?",
    ],
    Behavioral: [
      "Tell me about a dataset you cleaned recently and an unexpected issue you uncovered.",
      "Describe a time you had to explain a complex number to a non-technical teammate.",
      "Tell me about a tight hackathon or class deadline where you had to prioritize scope.",
      "How do you respond when a mentor points out an error in your analysis?",
      "Why are you interested in a Data Analytics internship right now?",
    ],
    Product: [
      "How would you investigate a sudden 15% drop in weekly active users?",
      "Which 3 KPIs matter most for a student attendance tracking product?",
      "How would you design an experiment to test a new budget nudge banner?",
      "What trade-off exists between dashboard density and quick daily decisions?",
      "How would you measure whether an internship filter actually helps students?",
    ],
  },
  "Frontend React Intern": {
    Technical: [
      "Walk me through how you structure reusable components in React and TypeScript.",
      "How do you prevent layout shift and keep a mobile web app fast on 360px screens?",
      "How do you ensure keyboard accessibility and WCAG AA contrast in custom controls?",
      "When would you lift state up vs. rely on React Query server cache?",
      "Tell me about a tricky UI state or hydration bug you debugged.",
    ],
    Behavioral: [
      "Tell me about a UI design disagreement with a teammate and how you resolved it.",
      "Describe a project you shipped from scratch and what you would refactor today.",
      "How do you handle feedback during a code review?",
      "Tell me about a time you prioritized accessibility or edge cases under time pressure.",
      "What excites you about building student-facing web products?",
    ],
    Product: [
      "How would you simplify a dense dashboard for first-time mobile users?",
      "What loading, empty, and error states are non-negotiable for an upload flow?",
      "How do you decide between tabs, modals, and dedicated detail routes?",
      "What makes a financial split tool feel trustworthy without clutter?",
      "How would you measure if users understand a consent toggle?",
    ],
  },
  "ML Engineering Intern": {
    Technical: [
      "Why might you choose TF-IDF + Logistic Regression over a large neural model for a student app?",
      "How do you prevent data leakage between training and test splits?",
      "How do you validate structured JSON outputs from an LLM with deterministic fallbacks?",
      "Explain precision vs. recall in flagging potentially risky internship listings.",
      "How do you evaluate a model when labeled ground truth is limited?",
    ],
    Behavioral: [
      "Tell me about a machine learning project you built and how you evaluated it.",
      "Describe a time an AI output was wrong and how you added guardrails.",
      "Tell me about working with noisy synthetic or student-collected data.",
      "How do you communicate model limitations honestly to stakeholders?",
      "What part of applied ML do you want to learn most during this internship?",
    ],
    Product: [
      "When should an app avoid calling an LLM and use deterministic math instead?",
      "How do you design an AI resume rewriter so it never fabricates metrics?",
      "What disclosures do users need when voice dictation hits cloud speech APIs?",
      "How should an automated risk scanner label listings without false safety guarantees?",
      "How do you gracefully degrade an AI feature when the Python service is offline?",
    ],
  },
};

interface CareerOverviewPayload {
  profile: {
    headline: string;
    skills: string[];
    projects: Array<{ title: string; summary: string }>;
    resumeText: string;
  };
  analyses: SavedAnalysis[];
  interviews: SavedInterview[];
}

export default function CareerPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"ats" | "rewriter" | "interview">("ats");
  const [role, setRole] = useState<string>("Data Analyst Intern");
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME);
  const [jobDescription, setJobDescription] = useState(SAMPLE_JD);
  const [atsResult, setAtsResult] = useState<AtsScoreOutput | null>(null);
  const [atsSource, setAtsSource] = useState<string | null>(null);
  const [bulletForRewriter, setBulletForRewriter] = useState<string | null>(null);

  const {
    data: overview,
    isLoading: overviewLoading,
    isError: overviewError,
    refetch: refetchOverview,
  } = useQuery<CareerOverviewPayload>({
    queryKey: ["career-overview"],
    queryFn: async () => {
      const res = await fetch("/api/career");
      if (!res.ok) throw new Error("Failed to load career overview");
      return res.json();
    },
  });

  const latestScore = atsResult?.overall_score ?? overview?.analyses?.[0]?.atsScore ?? null;

  return (
    <div className="space-y-6">
      {/* Compact Editorial Header */}
      <header className="space-y-5 border-b border-[var(--border-subtle)] pb-6">
        <SectionHeader
          as="h1"
          eyebrow="AI Career Lab"
          accentColor="var(--feat-career)"
          title="Resume Readiness & Interview Prep"
          description="Compare your resume against target job descriptions, rewrite bullets without fabricated metrics, and practice structured interviews."
          badge={
            <div className="flex flex-wrap items-center gap-2">
              <DemoDataBadge />
              <StatusPill
                status="watch"
                label="AI feedback may be imperfect; verify against your resume"
              />
            </div>
          }
        />

        <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
          <div className="p-4">
            <div className="text-xs text-[var(--text-secondary)]">Latest ATS Score</div>
            <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-[var(--accent-bg)]">
              {latestScore !== null ? `${latestScore}%` : "—"}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-[var(--text-secondary)]">Saved Checks</div>
            <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-[var(--text-primary)]">
              {overview?.analyses?.length ?? 0}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-[var(--text-secondary)]">Practice Evaluations</div>
            <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-[var(--text-primary)]">
              {overview?.interviews?.length ?? 0}
            </div>
          </div>
        </div>
      </header>

      {/* 3-Tab Modular Workflow */}
      <Tabs.Root
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "ats" | "rewriter" | "interview")}
        className="space-y-5"
      >
        <Tabs.List
          aria-label="Career Lab tools"
          className="grid grid-cols-1 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 sm:grid-cols-3"
        >
          <Tabs.Trigger
            value="ats"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] data-[state=active]:bg-[var(--accent-bg)] data-[state=active]:text-[var(--accent-fg)]"
          >
            <FileSearch className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>1. ATS Analysis</span>
          </Tabs.Trigger>
          <Tabs.Trigger
            value="rewriter"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] data-[state=active]:bg-[var(--accent-bg)] data-[state=active]:text-[var(--accent-fg)]"
          >
            <Wand2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>2. Bullet Rewriter</span>
          </Tabs.Trigger>
          <Tabs.Trigger
            value="interview"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] data-[state=active]:bg-[var(--accent-bg)] data-[state=active]:text-[var(--accent-fg)]"
          >
            <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>3. Mock Interview</span>
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="ats" className="focus:outline-none">
          <AtsBreakdownTab
            role={role}
            onRoleChange={setRole}
            roles={Object.keys(ROLE_QUESTIONS)}
            resumeText={resumeText}
            onResumeTextChange={setResumeText}
            jobDescription={jobDescription}
            onJobDescriptionChange={setJobDescription}
            atsResult={atsResult}
            atsSource={atsSource}
            onAtsSuccess={(ats, sourceMode) => {
              setAtsResult(ats);
              setAtsSource(sourceMode);
              if (ats.extracted_text) {
                setResumeText(ats.extracted_text);
              }
              queryClient.invalidateQueries({ queryKey: ["career-overview"] });
            }}
            onSendBulletToRewriter={(b) => {
              setBulletForRewriter(b);
              setActiveTab("rewriter");
            }}
            recentAnalyses={overview?.analyses ?? []}
            overviewLoading={overviewLoading}
            overviewError={overviewError}
            onRetryOverview={() => refetchOverview()}
          />
        </Tabs.Content>

        <Tabs.Content value="rewriter" className="focus:outline-none">
          <BulletRewriterTab
            resumeText={resumeText}
            jobDescription={jobDescription}
            initialBullet={bulletForRewriter}
          />
        </Tabs.Content>

        <Tabs.Content value="interview" className="focus:outline-none">
          <MockInterviewTab
            role={role}
            onRoleChange={setRole}
            roleQuestions={ROLE_QUESTIONS}
            recentInterviews={overview?.interviews ?? []}
            onInterviewSaved={() =>
              queryClient.invalidateQueries({ queryKey: ["career-overview"] })
            }
          />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
