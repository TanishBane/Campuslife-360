"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Image as ImageIcon, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { TimetableSlotView } from "@/db/repositories/attendance.repo";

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

export default function TimetablePage() {
  const queryClient = useQueryClient();
  const [draftSlots, setDraftSlots] = useState<DraftSlot[] | null>(null);
  const [extractionBanner, setExtractionBanner] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const { data, isLoading } = useQuery<{ slots: TimetableSlotView[] }>({
    queryKey: ["timetable"],
    queryFn: async () => {
      const res = await fetch("/api/attendance/timetable");
      if (!res.ok) throw new Error("Failed to load timetable");
      return res.json();
    },
  });

  const activeSlots: DraftSlot[] =
    draftSlots ??
    (data?.slots ?? []).map((s) => ({
      subjectCode: s.subjectCode,
      subjectName: s.subjectName,
      weekday: s.weekday,
      startTime: s.startTime,
      endTime: s.endTime,
      room: s.room,
    }));

  const extractMutation = useMutation({
    mutationFn: async (payload: { imageBase64: string; mimeType: string; ocrTextHint?: string }) => {
      const res = await fetch("/api/attendance/timetable/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Extraction failed");
      return res.json() as Promise<{
        data: { slots: DraftSlot[]; warnings: string[] };
        sourceMode: string;
        disclosure: string;
      }>;
    },
    onSuccess: (res) => {
      setDraftSlots(res.data.slots);
      setExtractionBanner(`${res.disclosure} (${res.sourceMode})`);
      setSavedBanner(null);
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (slots: DraftSlot[]) => {
      const res = await fetch("/api/attendance/timetable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slots }),
      });
      if (!res.ok) throw new Error("Save failed");
      return res.json();
    },
    onSuccess: () => {
      setDraftSlots(null);
      setExtractionBanner(null);
      setSavedBanner("Confirmed timetable saved.");
      queryClient.invalidateQueries({ queryKey: ["timetable"] });
      queryClient.invalidateQueries({ queryKey: ["attendance-dashboard"] });
    },
  });

  const handleFileUpload = async (file: File) => {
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
    const res = await fetch("/demo/sample-timetable.png");
    const blob = await res.blob();
    await handleFileUpload(new File([blob], "sample-timetable.png", { type: "image/png" }));
  };

  const updateRow = (index: number, patch: Partial<DraftSlot>) => {
    const next = [...activeSlots];
    next[index] = { ...next[index], ...patch };
    setDraftSlots(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/attendance"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--bg-muted)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Attendance
        </Link>
      </div>

      {/* Photo / Screenshot OCR Upload */}
      <section className="glass-card rounded-3xl p-6">
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Timetable Editor &amp; Photo OCR
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Upload a timetable photo or edit manually. Extracted schedules always open in this
          editable confirmation grid—OCR is never trusted blindly.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]">
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            Upload Timetable Photo
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
              }}
            />
          </label>

          <button
            type="button"
            disabled={extractMutation.isPending}
            onClick={handleUseSampleImage}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-sm font-medium hover:bg-[var(--bg-muted)]"
          >
            Try Sample NM College Timetable
          </button>
        </div>

        {extractionBanner && (
          <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300">
            <strong>Review Required:</strong> {extractionBanner}
          </div>
        )}
        {savedBanner && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs font-medium text-emerald-700 dark:text-[#34d399]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {savedBanner}
          </div>
        )}
      </section>

      {/* Editable Confirmation Grid */}
      <section className="glass-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">
            {draftSlots ? "Confirm Extracted Timetable" : "Saved Weekly Grid"}
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setDraftSlots([
                  ...activeSlots,
                  {
                    subjectCode: "NEW101",
                    subjectName: "New Subject",
                    weekday: 1,
                    startTime: "11:45",
                    endTime: "12:45",
                    room: "CR-101",
                  },
                ])
              }
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-muted)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Slot
            </button>
            <button
              type="button"
              disabled={saveMutation.isPending || activeSlots.length === 0}
              onClick={() => saveMutation.mutate(activeSlots)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--accent-bg)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)]"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Confirm &amp; Save Timetable
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="mt-4 h-32 animate-pulse rounded-2xl bg-[var(--bg-muted)]" />
        ) : (
          <div className="mt-4 space-y-2.5">
            {activeSlots.map((slot, idx) => (
              <div
                key={`${slot.subjectCode}-${idx}`}
                className="grid gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 md:grid-cols-[90px_1.5fr_90px_240px_1fr]"
              >
                <input
                  aria-label="Subject code"
                  value={slot.subjectCode}
                  onChange={(e) => updateRow(idx, { subjectCode: e.target.value })}
                  className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 text-xs font-semibold"
                />
                <input
                  aria-label="Subject name"
                  value={slot.subjectName}
                  onChange={(e) => updateRow(idx, { subjectName: e.target.value })}
                  className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 text-xs"
                />
                <select
                  aria-label="Weekday"
                  value={slot.weekday}
                  onChange={(e) => updateRow(idx, { weekday: Number(e.target.value) })}
                  className="min-h-10 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2 text-xs"
                >
                  {WEEKDAYS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  <input
                    aria-label="Start time"
                    type="time"
                    value={slot.startTime}
                    onChange={(e) => updateRow(idx, { startTime: e.target.value })}
                    className="min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2 text-xs tabular-nums"
                  />
                  <input
                    aria-label="End time"
                    type="time"
                    value={slot.endTime}
                    onChange={(e) => updateRow(idx, { endTime: e.target.value })}
                    className="min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2 text-xs tabular-nums"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    aria-label="Room"
                    value={slot.room}
                    onChange={(e) => updateRow(idx, { room: e.target.value })}
                    placeholder="Room"
                    className="min-h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-base)] px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${slot.subjectName}`}
                    onClick={() => setDraftSlots(activeSlots.filter((_, i) => i !== idx))}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10"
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
