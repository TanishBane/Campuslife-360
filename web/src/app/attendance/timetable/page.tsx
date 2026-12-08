"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileSpreadsheet,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type DragEvent } from "react";
import type { TimetableSlotView } from "@/db/repositories/attendance.repo";
import { cn } from "@/lib/utils";

const WEEKDAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

interface DraftSlot {
  subjectCode: string;
  subjectName: string;
  weekday: number;
  startTime: string;
  endTime: string;
  room: string;
}

const TIME_PATTERN = /^\d{2}:\d{2}$/;

function validateSlots(slots: DraftSlot[]): string | null {
  if (slots.length === 0) return "Add at least one class slot before saving.";
  for (let i = 0; i < slots.length; i += 1) {
    const slot = slots[i];
    if (!slot.subjectCode.trim()) return `Row ${i + 1}: Subject code is required.`;
    if (!slot.subjectName.trim()) return `Row ${i + 1}: Subject name is required.`;
    if (!TIME_PATTERN.test(slot.startTime) || !TIME_PATTERN.test(slot.endTime)) {
      return `Row ${i + 1}: Enter valid start and end times.`;
    }
    if (slot.endTime <= slot.startTime) {
      return `Row ${i + 1} (${slot.subjectCode}): End time must be after start time.`;
    }
  }
  return null;
}

export default function TimetablePage() {
  const queryClient = useQueryClient();
  const [draftSlots, setDraftSlots] = useState<DraftSlot[] | null>(null);
  const [dayFilter, setDayFilter] = useState<number | "all">("all");
  const [extractionBanner, setExtractionBanner] = useState<{
    disclosure: string;
    sourceMode: string;
    warnings: string[];
  } | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery<{ slots: TimetableSlotView[] }>({
    queryKey: ["timetable"],
    queryFn: async () => {
      const res = await fetch("/api/attendance/timetable");
      if (!res.ok) throw new Error("Failed to load saved timetable.");
      return res.json();
    },
  });

  const savedSlots: DraftSlot[] = (data?.slots ?? []).map((s) => ({
    subjectCode: s.subjectCode,
    subjectName: s.subjectName,
    weekday: s.weekday,
    startTime: s.startTime,
    endTime: s.endTime,
    room: s.room,
  }));

  const activeSlots: DraftSlot[] = useMemo(
    () => draftSlots ?? savedSlots,
    [draftSlots, savedSlots]
  );

  const visibleSlots = useMemo(() => {
    return activeSlots
      .map((slot, index) => ({ slot, index }))
      .filter(({ slot }) => dayFilter === "all" || slot.weekday === dayFilter);
  }, [activeSlots, dayFilter]);

  const extractMutation = useMutation({
    mutationFn: async (payload: { imageBase64: string; mimeType: string; ocrTextHint?: string }) => {
      setErrorMessage(null);
      const res = await fetch("/api/attendance/timetable/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Timetable extraction failed. Try another image or edit manually.");
      return res.json() as Promise<{
        data: { slots: DraftSlot[]; warnings: string[] };
        sourceMode: string;
        disclosure: string;
      }>;
    },
    onSuccess: (res) => {
      setDraftSlots(res.data.slots);
      setDayFilter("all");
      setExtractionBanner({
        disclosure: res.disclosure,
        sourceMode: res.sourceMode,
        warnings: res.data.warnings ?? [],
      });
      setSavedBanner(null);
    },
    onError: (err: Error) => {
      setErrorMessage(err.message);
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (slots: DraftSlot[]) => {
      setErrorMessage(null);
      const res = await fetch("/api/attendance/timetable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slots: slots.map((s) => ({
            ...s,
            subjectCode: s.subjectCode.trim().toUpperCase(),
            subjectName: s.subjectName.trim(),
            room: s.room.trim(),
          })),
        }),
      });
      if (!res.ok) throw new Error("Could not save timetable. Check slot fields and try again.");
      return res.json();
    },
    onSuccess: () => {
      setDraftSlots(null);
      setExtractionBanner(null);
      setSavedBanner("Confirmed timetable saved and synced with Smart Attendance.");
      queryClient.invalidateQueries({ queryKey: ["timetable"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => {
      setErrorMessage(err.message);
    },
  });

  const handleFileUpload = async (file: File) => {
    setErrorMessage(null);
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please upload an image file (PNG, JPG, or WEBP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Image exceeds 5 MB limit. Please upload a smaller screenshot.");
      return;
    }
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    const base64 = btoa(binary);
    extractMutation.mutate({
      imageBase64: base64,
      mimeType: file.type || "image/png",
    });
  };

  const handleUseSampleImage = async () => {
    setErrorMessage(null);
    try {
      const res = await fetch("/demo/sample-timetable.png");
      if (!res.ok) throw new Error("Sample timetable image not found.");
      const blob = await res.blob();
      await handleFileUpload(new File([blob], "sample-timetable.png", { type: "image/png" }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not load sample timetable.");
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileUpload(file);
    }
  };

  const updateRow = (index: number, patch: Partial<DraftSlot>) => {
    const next = [...activeSlots];
    next[index] = { ...next[index], ...patch };
    setDraftSlots(next);
    setSavedBanner(null);
  };

  const handleSave = () => {
    const validationError = validateSlots(activeSlots);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    saveMutation.mutate(activeSlots);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/attendance"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-sm font-medium transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Attendance
        </Link>

        <span className="text-xs tabular-nums text-[var(--text-secondary)]">
          {activeSlots.length} {activeSlots.length === 1 ? "slot" : "slots"}{" "}
          {draftSlots !== null ? "(unsaved draft)" : "saved"}
        </span>
      </div>

      {/* Photo / Screenshot OCR Upload */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              Timetable &amp; Photo OCR
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
              Enter your weekly timetable manually or upload a timetable photo. Extracted slots
              always open in the editable confirmation grid below so you can fix inaccurate fields
              before saving.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Human review required before save
          </span>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "mt-5 flex flex-col items-start justify-between gap-4 rounded-lg border border-dashed p-4 transition sm:flex-row sm:items-center",
            isDragging
              ? "border-[var(--accent-bg)] bg-[var(--accent-soft)]/25"
              : "border-[var(--border-subtle)] bg-[var(--bg-base)]"
          )}
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--accent-soft)] text-[var(--accent-soft-fg)]">
              <Upload className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                Drop a timetable image here, or browse from device
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                PNG, JPG, or WEBP up to 5 MB · Extracted fields remain editable in the draft table
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] transition hover:opacity-95 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent-bg)]",
                extractMutation.isPending && "pointer-events-none opacity-60"
              )}
            >
              {extractMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ImageIcon className="h-4 w-4" aria-hidden="true" />
              )}
              {extractMutation.isPending ? "Extracting..." : "Upload Photo"}
              <input
                type="file"
                accept="image/*"
                disabled={extractMutation.isPending}
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileUpload(file);
                  e.target.value = "";
                }}
              />
            </label>

            <button
              type="button"
              disabled={extractMutation.isPending}
              onClick={handleUseSampleImage}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] disabled:opacity-60"
            >
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              Try Sample Timetable
            </button>
          </div>
        </div>

        {extractionBanner && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 space-y-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Review Required ({extractionBanner.sourceMode}): {extractionBanner.disclosure}
              </span>
            </div>
            {extractionBanner.warnings.length > 0 && (
              <ul className="list-disc space-y-0.5 pl-6">
                {extractionBanner.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {savedBanner && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {savedBanner}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-medium text-rose-700 dark:text-rose-400"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {errorMessage}
          </div>
        )}
      </section>

      {/* Editable Confirmation Grid */}
      <section
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6"
        aria-labelledby="timetable-grid-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="timetable-grid-heading" className="font-display text-lg font-semibold">
              {draftSlots !== null ? "Review & Edit Extracted Schedule" : "Weekly Schedule Grid"}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {draftSlots !== null
                ? "Verify subject codes, weekdays, time windows, and rooms before saving."
                : "Used for Today's Schedule, leave-impact forecasts, and proximity windows."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {draftSlots !== null && (
              <button
                type="button"
                onClick={() => {
                  setDraftSlots(null);
                  setExtractionBanner(null);
                  setErrorMessage(null);
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3.5 py-2 text-xs font-medium transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Discard Draft
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSavedBanner(null);
                setDraftSlots([
                  ...activeSlots,
                  {
                    subjectCode: "NEW101",
                    subjectName: "New Subject",
                    weekday: dayFilter === "all" ? 1 : dayFilter,
                    startTime: "11:45",
                    endTime: "12:45",
                    room: "CR-101",
                  },
                ]);
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3.5 py-2 text-xs font-semibold transition hover:bg-[var(--bg-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Slot
            </button>
            <button
              type="button"
              disabled={saveMutation.isPending || activeSlots.length === 0}
              onClick={handleSave}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)] disabled:opacity-50"
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              Confirm &amp; Save Timetable
            </button>
          </div>
        </div>

        {/* Day filter strip */}
        {!isLoading && !isError && activeSlots.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter by weekday">
            <button
              type="button"
              aria-pressed={dayFilter === "all"}
              onClick={() => setDayFilter("all")}
              className={cn(
                "min-h-9 rounded-md border px-3 py-1 text-xs font-medium transition",
                dayFilter === "all"
                  ? "border-[var(--accent-bg)] bg-[var(--accent-bg)] font-semibold text-[var(--accent-fg)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              All Days ({activeSlots.length})
            </button>
            {WEEKDAYS.map((day) => {
              const count = activeSlots.filter((s) => s.weekday === day.value).length;
              return (
                <button
                  key={day.value}
                  type="button"
                  aria-pressed={dayFilter === day.value}
                  onClick={() => setDayFilter(day.value)}
                  className={cn(
                    "min-h-9 rounded-md border px-3 py-1 text-xs font-medium tabular-nums transition",
                    dayFilter === day.value
                      ? "border-[var(--accent-bg)] bg-[var(--accent-bg)] font-semibold text-[var(--accent-fg)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {day.label} ({count})
                </button>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <div className="mt-4 space-y-2.5" aria-busy="true" aria-label="Loading timetable slots">
            <div className="h-14 animate-pulse rounded-lg bg-[var(--bg-muted)]" />
            <div className="h-14 animate-pulse rounded-lg bg-[var(--bg-muted)]" />
            <div className="h-14 animate-pulse rounded-lg bg-[var(--bg-muted)]" />
          </div>
        ) : isError ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-xs">
            <span className="font-medium text-rose-700 dark:text-rose-400">
              Could not load your saved timetable.
            </span>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[var(--bg-card)] px-3 py-1.5 font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : activeSlots.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-base)] p-8 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No timetable configured yet
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Upload a timetable photo above, load the sample timetable, or click Add Slot to start
              entering your weekly classes manually.
            </p>
          </div>
        ) : visibleSlots.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-base)] p-6 text-center text-xs text-[var(--text-secondary)]">
            No classes scheduled on this day. Switch to &ldquo;All Days&rdquo; or click Add Slot to
            add one.
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            <div className="hidden px-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)] lg:grid lg:grid-cols-[100px_1.5fr_95px_240px_1fr] lg:gap-2">
              <span>Code</span>
              <span>Subject</span>
              <span>Day</span>
              <span>Time Window</span>
              <span>Room &amp; Remove</span>
            </div>

            {visibleSlots.map(({ slot, index }) => (
              <div
                key={index}
                className="grid gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] p-3 lg:grid-cols-[100px_1.5fr_95px_240px_1fr] lg:items-center"
              >
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)] lg:sr-only">
                    Subject code
                  </span>
                  <input
                    aria-label={`Row ${index + 1} subject code`}
                    value={slot.subjectCode}
                    onChange={(e) => updateRow(index, { subjectCode: e.target.value })}
                    className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs font-semibold uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)] lg:sr-only">
                    Subject name
                  </span>
                  <input
                    aria-label={`Row ${index + 1} subject name`}
                    value={slot.subjectName}
                    onChange={(e) => updateRow(index, { subjectName: e.target.value })}
                    className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)] lg:sr-only">
                    Weekday
                  </span>
                  <select
                    aria-label={`Row ${index + 1} weekday`}
                    value={slot.weekday}
                    onChange={(e) => updateRow(index, { weekday: Number(e.target.value) })}
                    className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                  >
                    {WEEKDAYS.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-1.5">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)] lg:sr-only">
                      Start time
                    </span>
                    <input
                      aria-label={`Row ${index + 1} start time`}
                      type="time"
                      value={slot.startTime}
                      onChange={(e) => updateRow(index, { startTime: e.target.value })}
                      className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 text-xs tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)] lg:sr-only">
                      End time
                    </span>
                    <input
                      aria-label={`Row ${index + 1} end time`}
                      type="time"
                      value={slot.endTime}
                      onChange={(e) => updateRow(index, { endTime: e.target.value })}
                      className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 text-xs tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                    />
                  </label>
                </div>

                <div className="flex items-end gap-1.5 lg:items-center">
                  <label className="block flex-1">
                    <span className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)] lg:sr-only">
                      Room
                    </span>
                    <input
                      aria-label={`Row ${index + 1} room`}
                      value={slot.room}
                      onChange={(e) => updateRow(index, { room: e.target.value })}
                      placeholder="Room"
                      className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                    />
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove ${slot.subjectName || `slot ${index + 1}`}`}
                    onClick={() => {
                      setSavedBanner(null);
                      setDraftSlots(activeSlots.filter((_, i) => i !== index));
                    }}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-rose-500 transition hover:bg-rose-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bg)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
