import { DemoFallbackLLMProvider } from "./fallback";
import { GeminiLLMProvider } from "./gemini";
import type { LLMProvider } from "./provider";
import { ResilientLLMProvider } from "./resilient";

export function getLLMProvider(): LLMProvider {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const fallback = new DemoFallbackLLMProvider();
  if (apiKey) {
    return new ResilientLLMProvider(new GeminiLLMProvider(apiKey), fallback);
  }
  return fallback;
}
