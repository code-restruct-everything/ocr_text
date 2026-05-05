import type { OcrProvider } from "./index";
import { withTimeout } from "../http";

function normalizeVpsUrl(url: string): string {
  const trimmed = url.replace(/\/$/, "");
  return trimmed.endsWith("/ocr") ? trimmed : `${trimmed}/ocr`;
}

function extractLatex(raw: unknown): string {
  if (!raw || typeof raw !== "object") {
    return "";
  }

  const obj = raw as Record<string, unknown>;
  if (typeof obj.latex === "string") {
    return obj.latex;
  }
  if (obj.data && typeof obj.data === "object" && typeof (obj.data as Record<string, unknown>).latex === "string") {
    return (obj.data as Record<string, string>).latex;
  }

  return "";
}

export const vpsOcrProvider: OcrProvider = async ({ image, env }) => {
  const baseUrl = env.VPS_OCR_URL?.trim();
  const apiKey = env.VPS_OCR_API_KEY?.trim();

  if (!baseUrl || !apiKey) {
    throw new Error("VPS provider missing required environment variables.");
  }

  const endpoint = normalizeVpsUrl(baseUrl);
  const formData = new FormData();
  formData.append("image", image, image.name || "formula.png");

  const response = await withTimeout(
    (signal) =>
      fetch(endpoint, {
        method: "POST",
        headers: {
          "X-API-Key": apiKey
        },
        body: formData,
        signal
      }),
    30000
  );

  let raw: unknown;
  try {
    raw = await response.json();
  } catch {
    raw = null;
  }

  if (!response.ok) {
    throw new Error("VPS OCR request failed.");
  }

  const latex = extractLatex(raw).trim();
  if (!latex) {
    throw new Error("VPS OCR returned empty result.");
  }

  return {
    latex,
    provider: "vps",
    raw
  };
};
