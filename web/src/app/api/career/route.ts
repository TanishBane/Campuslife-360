import { NextResponse } from "next/server";
import { z } from "zod";
import {
  fallbackAtsScore,
  getCareerOverview,
  saveMockInterview,
  saveResumeAnalysis,
  type AtsScoreOutput,
} from "@/db/repositories/career.repo";
import { getLLMProvider } from "@/lib/llm";
import { fetchAtsScoreFile, fetchAtsScoreText } from "@/lib/resilience/ai-service-client";
import { HttpError, parseJsonBody, withApiHandler } from "@/lib/resilience/api-handler";

export const GET = withApiHandler(async () => {
  return NextResponse.json(await getCareerOverview());
});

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

export const POST = withApiHandler(async (request, { requestId }) => {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    const jd = String(formData.get("jobDescription") ?? "");
    const jdTitle = String(formData.get("jdTitle") ?? "Uploaded Resume Check");

    if (!(file instanceof File) || jd.trim().length < 10) {
      throw new HttpError(
        400,
        "Upload a PDF/DOCX file and provide a job description.",
        "invalid_upload"
      );
    }

    const upstream = await fetchAtsScoreFile(file, jd, { requestId });
    let ats: AtsScoreOutput;
    let sourceMode: string;

    if (upstream.ok) {
      ats = upstream.data;
      sourceMode = "ai_service_file";
    } else {
      ats = fallbackAtsScore(await file.text(), jd);
      sourceMode = "ts_fallback";
    }

    await saveResumeAnalysis({ jdTitle, ats, sourceMode });
    return NextResponse.json({
      ats,
      sourceMode: upstream.ok ? "ai_service" : "ts_fallback",
      ...(upstream.ok ? {} : { fallbackReason: upstream.reason }),
    });
  }

  const body = await request.json();
  const data = parseJsonBody(jsonActionSchema, body);

  if (data.action === "ats") {
    const upstream = await fetchAtsScoreText(data.resumeText, data.jobDescription, { requestId });
    const ats = upstream.ok
      ? upstream.data
      : fallbackAtsScore(data.resumeText, data.jobDescription);
    const sourceMode = upstream.ok ? "ai_service" : "ts_fallback";

    await saveResumeAnalysis({ jdTitle: data.jdTitle, ats, sourceMode });
    return NextResponse.json({
      ats,
      sourceMode,
      ...(upstream.ok ? {} : { fallbackReason: upstream.reason }),
    });
  }

  const provider = getLLMProvider();

  if (data.action === "rewrite") {
    const res = await provider.rewriteResumeBullet({
      bullet: data.bullet,
      jobDescription: data.jobDescription,
      sourceResumeText: data.sourceResumeText,
    });
    return NextResponse.json(res);
  }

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
});
