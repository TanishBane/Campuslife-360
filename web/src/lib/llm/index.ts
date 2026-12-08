import { DemoFallbackLLMProvider } from "./fallback";
import { GeminiLLMProvider } from "./gemini";
import type { LLMProvider } from "./provider";

export function getLLMProvider(): LLMProvider {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    return new GeminiLLMProvider(apiKey);
  }
  return new DemoFallbackLLMProvider();
}
