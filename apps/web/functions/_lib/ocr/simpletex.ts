import type { OcrProvider, Env } from "./index";
import { withTimeout } from "../http";

function extractSimpleTexLatex(raw: unknown): string {
  if (!raw || typeof raw !== "object") {
    return "";
  }

  const obj = raw as Record<string, unknown>;
  const data = obj.data && typeof obj.data === "object" ? (obj.data as Record<string, unknown>) : null;

  const candidates = [
    obj.latex,
    data?.latex,
    data?.result,
    obj.result,
    obj.formula
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  return "";
}

export function createSimpleTexAuthHeaders(env: Env): HeadersInit {
  // TODO: Verify the exact SimpleTex signature rules with the official SimpleTex API documentation.
  // This implementation supports UAT token mode first.
  if (env.SIMPLETEX_UAT?.trim()) {
    return {
      Authorization: `Bearer ${env.SIMPLETEX_UAT.trim()}`
    };
  }

  if (env.SIMPLETEX_APP_ID?.trim() && env.SIMPLETEX_APP_SECRET?.trim()) {
    return {
      "X-App-Id": env.SIMPLETEX_APP_ID.trim(),
      "X-App-Secret": env.SIMPLETEX_APP_SECRET.trim()
    };
  }

  return {};
}

export const simpletexOcrProvider: OcrProvider = async ({ image, env }) => {
  const apiUrl = env.SIMPLETEX_API_URL?.trim();
  if (!apiUrl) {
    throw new Error("SimpleTex provider missing SIMPLETEX_API_URL.");
  }

  const authHeaders = createSimpleTexAuthHeaders(env);
  if (Object.keys(authHeaders).length === 0) {
    throw new Error("SimpleTex provider missing credentials.");
  }

  const formData = new FormData();
  formData.append("file", image, image.name || "formula.png");

  const response = await withTimeout(
    (signal) =>
      fetch(apiUrl, {
        method: "POST",
        headers: authHeaders,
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
    throw new Error("SimpleTex request failed.");
  }

  const latex = extractSimpleTexLatex(raw);
  if (!latex) {
    throw new Error("SimpleTex returned empty OCR result.");
  }

  return {
    latex,
    provider: "simpletex",
    raw
  };
};
