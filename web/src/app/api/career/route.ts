import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  fallbackAtsScore,
  getCareerOverview,
  saveMockInterview,
  saveResumeAnalysis,
  type AtsScoreOutput,
} from "@/db/repositories/career.repo";
import {
  apiErrorResponse,
  BadRequestError,
  parseJsonBody,
  ServiceUnavailableError,
  UnprocessableError,
} from "@/lib/api-response";
import { getLLMProvider } from "@/lib/llm";
import { DemoFallbackLLMProvider } from "@/lib/llm/fallback";

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const ALLOWED_RESUME_EXTENSIONS = [".pdf", ".docx", ".txt", ".md"];

export async function GET() {
  try {
    return NextResponse.json(await getCareerOverview());
  } catch (err) {
    return apiErrorResponse(err);
  }
}

const jsonActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ats"),
    jdTitle: z.string().trim().min(1).max(120).default("Target Internship"),
    resumeText: z.string().trim().min(10).max(100_000),
    jobDescription: z.string().trim().min(10).max(50_000),
  }),
  z.object({
    action: z.literal("rewrite"),
    bullet: z.string().trim().min(5).max(1000),
    jobDescription: z.string().trim().min(5).max(50_000),
    sourceResumeText: z.string().trim().min(5).max(100_000),
  }),
  z.object({
    action: z.literal("interview"),
    role: z.string().trim().min(2).max(120),
    question: z.string().trim().min(5).max(1000),
    answer: z.string().trim().min(3).max(10_000),
  }),
]);

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    const aiUrl = process.env.AI_SERVICE_URL ?? "http://127.0.0.1:8000";

    // Handle PDF/DOCX/TXT file upload for ATS scoring
    if (contentType.includes("multipart/form-data")) {
      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        throw new BadRequestError("Invalid multipart form payload.");
      }

      const file = formData.get("file");
      const jd = String(formData.get("jobDescription") ?? "").trim();
      const jdTitle = String(formData.get("jdTitle") ?? "Uploaded Resume Check").trim() || "Uploaded Resume Check";

      if (!(file instanceof File) || jd.length < 10) {
        throw new BadRequestError("Upload a resume file and provide a job description (min 10 chars).");
      }
      if (file.size === 0) {
        throw new UnprocessableError("Uploaded resume file is empty.");
      }
      if (file.size > MAX_RESUME_BYTES) {
        throw new UnprocessableError("Resume file exceeds the 5 MB limit.");
      }

      const lowerName = file.name.toLowerCase();
      if (!ALLOWED_RESUME_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
        throw new UnprocessableError(
          "Unsupported file format. Please upload a PDF, DOCX, or TXT resume."
        );
      }

      let aiClientError: string | null = null;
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
        if (res.status >= 400 && res.status < 500) {
          const errJson = (await res.json().catch(() => null)) as {
            detail?: string;
            error?: string;
          } | null;
          aiClientError =
            errJson?.detail || errJson?.error || "Could not extract readable text from resume file.";
        }
      } catch {
        // Fallback when ai-service is offline/cold-starting
      }

      if (aiClientError) {
        throw new UnprocessableError(aiClientError);
      }

      const isPlainText =
        lowerName.endsWith(".txt") || lowerName.endsWith(".md") || file.type.startsWith("text/");
      if (!isPlainText) {
        throw new ServiceUnavailableError(
          "Resume file parser service is offline or starting up. Paste your resume text or upload a .txt file for local ATS fallback."
        );
      }

      const rawText = (await file.text()).trim();
      if (rawText.length < 10) {
        throw new UnprocessableError("Uploaded text resume has insufficient content.");
      }
      const ats = fallbackAtsScore(rawText, jd);
      await saveResumeAnalysis({ jdTitle, ats, sourceMode: "ts_fallback" });
      return NextResponse.json({ ats, sourceMode: "ts_fallback" });
    }

    const data = await parseJsonBody(request, jsonActionSchema);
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
        // Fall through to TS fallback when ai-service is offline/cold-starting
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
  } catch (err) {
    return apiErrorResponse(err);
  }
}
