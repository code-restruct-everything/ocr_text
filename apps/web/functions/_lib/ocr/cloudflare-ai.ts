import type { OcrProvider } from "./index";
import { arrayBufferToDataUrl, withTimeout } from "../http";

const DEFAULT_MODEL = "@cf/meta/llama-3.2-11b-vision-instruct";

export function cleanLatexOutput(input: string): string {
  let output = input.trim();

  output = output.replace(/^```[a-zA-Z]*\s*/u, "").replace(/```$/u, "").trim();
  output = output.replace(/^\$\$?/, "").replace(/\$\$?$/, "").trim();
  output = output.replace(/^\\\[/, "").replace(/\\\]$/, "").trim();

  return output;
}

export function extractLatexFromAiResponse(response: unknown): string {
  if (typeof response === "string") {
    return cleanLatexOutput(response);
  }

  if (!response || typeof response !== "object") {
    return "";
  }

  const obj = response as Record<string, unknown>;
  const candidates: unknown[] = [obj.response, obj.result, obj.text];

  for (const candidate of candidates) {
    if (typeof candidate === "string") {
      const cleaned = cleanLatexOutput(candidate);
      if (cleaned) {
        return cleaned;
      }
    }
  }

  return "";
}

export const cloudflareAiOcrProvider: OcrProvider = async ({ imageArrayBuffer, mimeType, env }) => {
  if (!env.AI || typeof env.AI.run !== "function") {
    throw new Error("Cloudflare AI binding is not configured.");
  }

  const model = env.CLOUDFLARE_AI_MODEL?.trim() || DEFAULT_MODEL;
  const dataUrl = arrayBufferToDataUrl(imageArrayBuffer, mimeType);

  const response = await withTimeout(
    async () => {
      return env.AI!.run(model, {
        messages: [
          {
            role: "system",
            content: "You are a precise OCR engine for mathematical formulas. Return only valid LaTeX. Do not explain."
          },
          {
            role: "user",
            content:
              "Transcribe the mathematical formula in this image into LaTeX. Return only the LaTeX source, without markdown fences, without dollar signs, without explanation."
          }
        ],
        image: dataUrl
      });
    },
    30000
  );

  const latex = extractLatexFromAiResponse(response);
  if (!latex) {
    throw new Error("Cloudflare AI did not return valid LaTeX.");
  }

  return {
    latex,
    provider: "cloudflare-ai",
    raw: response
  };
};
