import Anthropic from "@anthropic-ai/sdk";
import type { VisionClient } from "./extract";
import { createGeminiVisionClient } from "./gemini";

export type VisionProvider = "anthropic" | "gemini";

export interface Vision {
  provider: VisionProvider;
  model: string;
  client: VisionClient;
}

type EnvLike = Record<string, string | undefined>;

export function visionProviderOf(e: EnvLike = process.env): VisionProvider {
  return e.VISION_PROVIDER === "gemini" ? "gemini" : "anthropic";
}

/** True when the key of the SELECTED provider exists. */
export function visionConfigured(e: EnvLike = process.env): boolean {
  return visionProviderOf(e) === "gemini" ? Boolean(e.GEMINI_API_KEY) : Boolean(e.ANTHROPIC_API_KEY);
}

/** Reads only the selected provider's variables; returns null when its key is missing. */
export function visionFromEnv(e: EnvLike = process.env): Vision | null {
  if (!visionConfigured(e)) return null;
  if (visionProviderOf(e) === "gemini") {
    return {
      provider: "gemini",
      model: e.GEMINI_MODEL || "gemini-3.8-flash",
      client: createGeminiVisionClient({ apiKey: e.GEMINI_API_KEY! }),
    };
  }
  return {
    provider: "anthropic",
    model: e.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    client: new Anthropic({ apiKey: e.ANTHROPIC_API_KEY! }) as unknown as VisionClient,
  };
}
