import type {
  BulletRewriteResult,
  InterviewRubricResult,
  ProviderResponse,
  TimetableExtractionResult,
} from "./schemas";

export interface LLMProvider {
  extractTimetable(
    imageBase64: string,
    mimeType: string
  ): Promise<ProviderResponse<TimetableExtractionResult>>;

  rewriteResumeBullet(params: {
    bullet: string;
    jobDescription: string;
    sourceResumeText: string;
  }): Promise<ProviderResponse<BulletRewriteResult>>;

  evaluateMockInterview(params: {
    role: string;
    question: string;
    answer: string;
  }): Promise<ProviderResponse<InterviewRubricResult>>;
}
