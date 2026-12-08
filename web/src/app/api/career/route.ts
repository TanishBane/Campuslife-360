import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  fallbackAtsScore,
  getCareerOverview,
  saveMockInterview,
  saveResumeAnalysis,
  type AtsScoreOutput,
} from "@/db/repositories/career.repo";
import { getLLMProvider } from "@/lib/llm";
import { DemoFallbackLLMProvider } from "@/lib/llm/fallback";

export async function GET() {
  return NextResponse.json(await getCareerOverview());
}

const jsonActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ats"),
    jdTitle: z.string().default("Target Internship"),
    resumeText: z.string().min(10),
    jobDescription: z.string().min(10),
  }),
  z.object({
    action: z.literal("rewrite"),
    bullet: z.string().min(5),
    jobDescription: z.string().min(5),
    sourceResumeText: z.string().min(5),
  }),
  z.object({
    action: z.literal("interview"),
    role: z.string().min(2),
    question: z.string().min(5),
    answer: z.string().min(3),
  }),
]);

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  const aiUrl = process.env.AI_SERVICE_URL ?? "http://127.0.0.1:8000";

  // Handle PDF/DOCX file upload for ATS scoring
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    const jd = String(formData.get("jobDescription") ?? "");
    const jdTitle = String(formData.get("jdTitle") ?? "Uploaded Resume Check");

    if (!(file instanceof File) || jd.trim().length < 10) {
      return NextResponse.json(
        { error: "Upload a PDF/DOCX file and provide a job description." },
        { status: 400 }
      );
    }

    try {
      const forward = new FormData();
      forward.append("file", file);
      forward.append("job_description", jd);

      const res = await fetch(`${aiUrl}/ats-score-file`, {
        method: "POST",
        body: forward,
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const ats = (await res.json()) as AtsScoreOutput;
        await saveResumeAnalysis({ jdTitle, ats, sourceMode: "ai_service_file" });
        return NextResponse.json({ ats, sourceMode: "ai_service" });
      }
    } catch {
      // Fallback to plain-text decoding if ai-service is offline
    }

    const rawText = await file.text();
    const ats = fallbackAtsScore(rawText, jd);
    await saveResumeAnalysis({ jdTitle, ats, sourceMode: "ts_fallback" });
    return NextResponse.json({ ats, sourceMode: "ts_fallback" });
  }

  const body = await request.json();
  const parsed = jsonActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  if (data.action === "ats") {
    let ats: AtsScoreOutput | null = null;
    let sourceMode = "ai_service";
    try {
      const res = await fetch(`${aiUrl}/ats-score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume_text: data.resumeText,
          job_description: data.jobDescription,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        ats = (await res.json()) as AtsScoreOutput;
      }
    } catch {
      // Fall through to TS fallback
    }
    if (!ats) {
      ats = fallbackAtsScore(data.resumeText, data.jobDescription);
      sourceMode = "ts_fallback";
    }
    await saveResumeAnalysis({ jdTitle: data.jdTitle, ats, sourceMode });
    return NextResponse.json({ ats, sourceMode });
  }

  const provider = getLLMProvider();
  if (data.action === "rewrite") {
    try {
      const res = await provider.rewriteResumeBullet({
        bullet: data.bullet,
        jobDescription: data.jobDescription,
        sourceResumeText: data.sourceResumeText,
      });
      return NextResponse.json(res);
    } catch {
      const res = await new DemoFallbackLLMProvider().rewriteResumeBullet({
        bullet: data.bullet,
        jobDescription: data.jobDescription,
        sourceResumeText: data.sourceResumeText,
      });
      return NextResponse.json(res);
    }
  }

  try {
    const res = await provider.evaluateMockInterview({
      role: data.role,
      question: data.question,
      answer: data.answer,
    });
    await saveMockInterview({
      role: data.role,
      question: data.question,
      answer: data.answer,
      rubric: res.data,
      sourceMode: res.sourceMode,
    });
    return NextResponse.json(res);
  } catch {
    const res = await new DemoFallbackLLMProvider().evaluateMockInterview({
      role: data.role,
      question: data.question,
      answer: data.answer,
    });
    await saveMockInterview({
      role: data.role,
      question: data.question,
      answer: data.answer,
      rubric: res.data,
      sourceMode: res.sourceMode,
    });
    return NextResponse.json(res);
  }
}
