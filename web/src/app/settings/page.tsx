"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Briefcase,
  CheckCircle2,
  Database,
  Download,
  GraduationCap,
  Loader2,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sliders,
  User,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  PrototypeBadge,
  ProfileAvatar,
  SectionHeader,
  SkeletonCard,
  StatusPill,
} from "@/components/shared";
import type { SettingsDashboardData } from "@/db/repositories/settings.repo";

const THRESHOLD_PRESETS = [
  { value: 75, label: "75% (NM College)" },
  { value: 80, label: "80% (Strict)" },
  { value: 85, label: "85% (Honors)" },
];

export default function SettingsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery<SettingsDashboardData>({
    queryKey: ["settings-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/settings");
      if (!res.ok) throw new Error("Failed to load settings");
      return res.json();
    },
  });

  // Form states initialized when data loads
  const [studentName, setStudentName] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [branch, setBranch] = useState("");
  const [semester, setSemester] = useState("");

  const [threshold, setThreshold] = useState(75);
  const [campusRadius, setCampusRadius] = useState(250);
  const [simulatePresence, setSimulatePresence] = useState(false);

  const [allowance, setAllowance] = useState("12000");
  const [fixedCosts, setFixedCosts] = useState("4500");
  const [savingsGoal, setSavingsGoal] = useState("2500");

  const [headline, setHeadline] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [newInterest, setNewInterest] = useState("");

  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setStudentName(data.profile.studentName);
    setCollegeName(data.profile.collegeName);
    setBranch(data.profile.branch);
    setSemester(data.profile.semester);
    setThreshold(data.attendance.threshold);
    setCampusRadius(data.attendance.campusRadiusMeters);
    setSimulatePresence(data.attendance.simulateCampusPresence);
    setAllowance(String(data.finance.monthlyAllowanceInr));
    setFixedCosts(String(data.finance.fixedCostsInr));
    setSavingsGoal(String(data.finance.savingsGoalInr));
    setHeadline(data.career.headline);
    setSkills(data.career.skills);
    setInterests(data.career.interests);
  }, [data]);

  const patchMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(
          typeof body?.error === "string" ? body.error : "Could not save settings. Check inputs."
        );
      }
      return res.json() as Promise<SettingsDashboardData>;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["settings-dashboard"], updated);
      queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["coach-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["privacy-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["internhub-listings"] });
      setValidationError(null);
      setStatusNotice("Settings saved.");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading settings">
        <SkeletonCard lines={3} hasHeader />
        <div className="grid gap-5 lg:grid-cols-2">
          <SkeletonCard lines={4} hasHeader />
          <SkeletonCard lines={4} hasHeader />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card role="alert">
        <CardContent className="py-10 text-center space-y-4">
          <AlertCircle className="mx-auto h-7 w-7 text-rose-500" aria-hidden="true" />
          <div>
            <h1 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Unable to load Settings
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Could not fetch student preferences and privacy controls.
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </CardContent>
      </Card>
    );
  }

  const parsedAllowance = Number(allowance);
  const parsedFixed = Number(fixedCosts);
  const parsedSavings = Number(savingsGoal);
  const discretionaryPool =
    (Number.isFinite(parsedAllowance) ? parsedAllowance : 0) -
    (Number.isFinite(parsedFixed) ? parsedFixed : 0) -
    (Number.isFinite(parsedSavings) ? parsedSavings : 0);

  const handleSaveProfileAndAcademic = () => {
    if (!studentName.trim() || !collegeName.trim() || !branch.trim() || !semester.trim()) {
      setValidationError("Profile name, college, branch, and semester cannot be empty.");
      return;
    }
    setStatusNotice(null);
    patchMutation.mutate({
      profile: {
        studentName: studentName.trim(),
        collegeName: collegeName.trim(),
        branch: branch.trim(),
        semester: semester.trim(),
      },
    });
  };

  const handleSaveAttendance = () => {
    if (!Number.isInteger(threshold) || threshold < 50 || threshold > 100) {
      setValidationError("Attendance threshold must be between 50% and 100%.");
      return;
    }
    if (!Number.isInteger(campusRadius) || campusRadius < 50 || campusRadius > 2000) {
      setValidationError("Campus geofence radius must be between 50m and 2000m.");
      return;
    }
    setStatusNotice(null);
    patchMutation.mutate({
      attendance: {
        threshold,
        campusRadiusMeters: campusRadius,
        simulateCampusPresence: simulatePresence,
      },
    });
  };

  const handleSaveFinance = () => {
    if (
      !Number.isFinite(parsedAllowance) ||
      parsedAllowance < 0 ||
      !Number.isFinite(parsedFixed) ||
      parsedFixed < 0 ||
      !Number.isFinite(parsedSavings) ||
      parsedSavings < 0
    ) {
      setValidationError("Financial values must be valid non-negative INR amounts.");
      return;
    }
    setStatusNotice(null);
    patchMutation.mutate({
      finance: {
        monthlyAllowanceInr: parsedAllowance,
        fixedCostsInr: parsedFixed,
        savingsGoalInr: parsedSavings,
      },
    });
  };

  const handleSaveCareer = () => {
    if (headline.trim().length < 2) {
      setValidationError("Career headline must be at least 2 characters.");
      return;
    }
    setStatusNotice(null);
    patchMutation.mutate({
      career: {
        headline: headline.trim(),
        skills,
        interests,
      },
    });
  };

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setNewSkill("");
  };

  const addInterest = () => {
    const trimmed = newInterest.trim();
    if (!trimmed) return;
    if (!interests.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setInterests((prev) => [...prev, trimmed]);
    }
    setNewInterest("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardContent className="space-y-4">
          <SectionHeader
            as="h1"
            eyebrow="Settings & Personalisation"
            title="Student Preferences & Controls"
            description="Configure your academic profile, attendance threshold, revocable location permission, financial baselines, career skills, and domain-isolated privacy."
            badge={<PrototypeBadge />}
            action={
              <Link
                href="/privacy"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <ShieldCheck className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
                <span>Privacy Center</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />

          {(validationError || patchMutation.isError) && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-700 dark:text-[#fb7185]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {validationError ??
                  (patchMutation.error as Error)?.message ??
                  "Failed to update settings."}
              </span>
            </div>
          )}

          {statusNotice && !validationError && !patchMutation.isError && (
            <div
              role="status"
              className="flex items-center justify-between gap-2 rounded-lg border border-emerald-600/25 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-[#34d399]"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {statusNotice}
              </span>
              <button
                type="button"
                aria-label="Dismiss saved notice"
                onClick={() => setStatusNotice(null)}
                className="rounded-md p-1 hover:bg-emerald-500/15"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 1. Profile & Academic Details */}
        <Card className="lg:col-span-6">
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Profile &amp; Academic Details
                </h2>
              </div>
              <ProfileAvatar className="h-12 w-12 rounded-xl" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-name"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Display Name
                </label>
                <input
                  id="settings-name"
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="settings-semester"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Year / Semester
                </label>
                <input
                  id="settings-semester"
                  type="text"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="settings-college"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  College / Campus
                </label>
                <input
                  id="settings-college"
                  type="text"
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="settings-branch"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Program / Branch
                </label>
                <input
                  id="settings-branch"
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={patchMutation.isPending}
              onClick={handleSaveProfileAndAcademic}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-95 disabled:opacity-60"
            >
              {patchMutation.isPending && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              Save Profile &amp; Academic Details
            </button>
          </CardContent>
        </Card>

        {/* 2. Attendance Preferences & Location Permissions */}
        <Card className="lg:col-span-6">
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Attendance &amp; Location Permissions
              </h2>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="settings-threshold-range"
                  className="text-xs font-medium text-[var(--text-primary)]"
                >
                  Minimum Attendance Threshold
                </label>
                <span className="font-display text-xl font-bold tabular-nums text-[var(--accent-bg)]">
                  {threshold}%
                </span>
              </div>

              <input
                id="settings-threshold-range"
                type="range"
                min={50}
                max={100}
                step={1}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full accent-[var(--accent-bg)]"
              />

              <div className="flex flex-wrap gap-1.5">
                {THRESHOLD_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setThreshold(preset.value)}
                    className={`min-h-8 rounded-md border px-2.5 text-[11px] font-medium tabular-nums transition ${
                      threshold === preset.value
                        ? "border-[var(--accent-bg)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="settings-radius"
                    className="block text-[11px] font-medium text-[var(--text-secondary)]"
                  >
                    Campus Geofence Radius (meters)
                  </label>
                  <input
                    id="settings-radius"
                    type="number"
                    min={50}
                    max={2000}
                    value={campusRadius}
                    onChange={(e) => setCampusRadius(Number(e.target.value))}
                    className="mt-1 min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm tabular-nums text-[var(--text-primary)]"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={simulatePresence}
                    onClick={() => setSimulatePresence((v) => !v)}
                    className={`min-h-10 w-full rounded-lg border px-3 text-xs font-medium transition ${
                      simulatePresence
                        ? "border-[var(--accent-bg)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-secondary)]"
                    }`}
                  >
                    Demo Sim Presence: {simulatePresence ? "ON" : "OFF"}
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={patchMutation.isPending}
                onClick={handleSaveAttendance}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-95"
              >
                <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
                Save Attendance Settings
              </button>
            </div>

            {/* Revocable Location Permission */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <MapPin className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                  Foreground-Only Location Permission
                </div>
                <p className="leading-relaxed text-[var(--text-secondary)]">
                  {data.locationConsent.retentionSummary} Revocable anytime; never runs in the
                  background.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={data.locationConsent.granted}
                aria-label="Toggle foreground location consent"
                disabled={patchMutation.isPending}
                onClick={() => {
                  setStatusNotice(null);
                  patchMutation.mutate({ locationConsent: !data.locationConsent.granted });
                }}
                className={`min-h-11 shrink-0 rounded-lg border px-3.5 text-xs font-semibold transition ${
                  data.locationConsent.granted
                    ? "border-emerald-600/30 bg-emerald-500/15 text-emerald-800 dark:text-[#34d399]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)]"
                }`}
              >
                {data.locationConsent.granted ? "Allowed" : "Revoked"}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* 3. Financial Preferences */}
        <Card className="lg:col-span-6">
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Financial Preferences (Smart UPI Coach)
                </h2>
              </div>
              <StatusPill
                status={discretionaryPool >= 0 ? "safe" : "danger"}
                label={`Pool: ₹${discretionaryPool.toLocaleString("en-IN")}`}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="settings-allowance"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Monthly Allowance (₹)
                </label>
                <input
                  id="settings-allowance"
                  type="number"
                  min={0}
                  value={allowance}
                  onChange={(e) => setAllowance(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm tabular-nums text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="settings-fixed"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Fixed Commitments (₹)
                </label>
                <input
                  id="settings-fixed"
                  type="number"
                  min={0}
                  value={fixedCosts}
                  onChange={(e) => setFixedCosts(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm tabular-nums text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="settings-savings"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Default Savings Target (₹)
                </label>
                <input
                  id="settings-savings"
                  type="number"
                  min={0}
                  value={savingsGoal}
                  onChange={(e) => setSavingsGoal(e.target.value)}
                  className="mt-1 min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm tabular-nums text-[var(--text-primary)]"
                />
              </div>
            </div>

            <p className="text-xs text-[var(--text-secondary)]">
              No automatic bank/UPI syncing — used strictly to compute your local Safe-to-Spend
              budget.
            </p>

            <button
              type="button"
              disabled={patchMutation.isPending}
              onClick={handleSaveFinance}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-95"
            >
              Save Financial Preferences
            </button>
          </CardContent>
        </Card>

        {/* 4. Career Interests & Skills */}
        <Card className="lg:col-span-6">
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Career Interests &amp; Skills
              </h2>
            </div>

            <div>
              <label
                htmlFor="settings-headline"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Career Profile Headline
              </label>
              <input
                id="settings-headline"
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Skills (used for InternHub explainable matching)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((sk) => (
                  <span
                    key={sk}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                  >
                    {sk}
                    <button
                      type="button"
                      aria-label={`Remove skill ${sk}`}
                      onClick={() => setSkills((prev) => prev.filter((item) => item !== sk))}
                      className="rounded-sm p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  aria-label="Add skill"
                  placeholder="Add skill (e.g. Power BI)"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  className="min-h-10 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                Target Role Interests
              </div>
              <div className="flex flex-wrap gap-1.5">
                {interests.map((interest) => (
                  <span
                    key={interest}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]"
                  >
                    {interest}
                    <button
                      type="button"
                      aria-label={`Remove interest ${interest}`}
                      onClick={() =>
                        setInterests((prev) => prev.filter((item) => item !== interest))
                      }
                      className="rounded-sm p-0.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  aria-label="Add career interest"
                  placeholder="Add role interest (e.g. Product Analytics)"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addInterest();
                    }
                  }}
                  className="min-h-10 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={addInterest}
                  className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={patchMutation.isPending}
              onClick={handleSaveCareer}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-95"
            >
              Save Career Profile
            </button>
          </CardContent>
        </Card>

        {/* 5. Notification Settings */}
        <Card className="lg:col-span-6">
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Notification Preferences
              </h2>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  [
                    "attendanceRisk",
                    "Attendance Risk Alerts",
                    "Surface subjects dropping near or below your threshold.",
                    data.notifications.attendanceRisk,
                  ],
                  [
                    "eodReview",
                    "End-of-Day Review Reminders",
                    "Prompt to confirm or correct suggested lecture logs.",
                    data.notifications.eodReview,
                  ],
                  [
                    "budgetNudges",
                    "Safe-to-Spend Budget Nudges",
                    "Show category pace and discretionary warnings in Coach.",
                    data.notifications.budgetNudges,
                  ],
                  [
                    "splitReminders",
                    "Campus Split Settlement Reminders",
                    "Show pending group settlements in your header popover.",
                    data.notifications.splitReminders,
                  ],
                ] as const
              ).map(([key, title, desc, enabled]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3"
                >
                  <div className="text-xs">
                    <div className="font-semibold text-[var(--text-primary)]">{title}</div>
                    <div className="text-[var(--text-secondary)]">{desc}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={title}
                    disabled={patchMutation.isPending}
                    onClick={() => {
                      setStatusNotice(null);
                      patchMutation.mutate({ notifications: { [key]: !enabled } });
                    }}
                    className={`min-h-10 min-w-20 shrink-0 rounded-lg border px-3 text-xs font-semibold transition ${
                      enabled
                        ? "border-emerald-600/30 bg-emerald-500/15 text-emerald-800 dark:text-[#34d399]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {enabled ? "On" : "Off"}
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 6. Privacy Isolation & Data Management */}
        <Card className="lg:col-span-6">
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[var(--accent-bg)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Privacy Controls &amp; Data Management
              </h2>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Recruiters can view ONLY the Career Profile fields enabled below — financial,
              attendance, and location tables remain structurally isolated.
            </p>

            <div className="space-y-2">
              {(
                [
                  ["shareHeadline", "share_headline", "Share Headline", data.career.shareHeadline],
                  ["shareSkills", "share_skills", "Share Skills", data.career.shareSkills],
                  ["shareProjects", "share_projects", "Share Projects", data.career.shareProjects],
                ] as const
              ).map(([key, column, label, active]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">{label}</div>
                    <div className="font-mono text-[11px] text-[var(--text-tertiary)]">
                      {column}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={active}
                    aria-label={`${label} (${column})`}
                    disabled={patchMutation.isPending}
                    onClick={() => {
                      setStatusNotice(null);
                      patchMutation.mutate({ recruiterShare: { [key]: !active } });
                    }}
                    className={`min-h-10 min-w-20 rounded-lg border px-3 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--accent-bg)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {active ? "Shared" : "Hidden"}
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--border-subtle)] pt-3">
              <a
                href="/api/privacy?export=json"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <Download className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                Export My Data (JSON)
              </a>

              <Link
                href="/privacy"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <Database className="h-3.5 w-3.5 text-[var(--accent-bg)]" aria-hidden="true" />
                Full Privacy &amp; Wipe Controls
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
