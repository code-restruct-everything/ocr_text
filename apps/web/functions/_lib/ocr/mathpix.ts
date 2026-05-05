import type { OcrProvider } from "./index";
import { arrayBufferToDataUrl, withTimeout } from "../http";

const MATHPIX_API_URL = "https://api.mathpix.com/v3/text";

export const mathpixOcrProvider: OcrProvider = async ({ imageArrayBuffer, mimeType, env }) => {
  const appId = env.MATHPIX_APP_ID?.trim();
  const appKey = env.MATHPIX_APP_KEY?.trim();

  if (!appId || !appKey) {
    throw new Error("Mathpix provider missing required environment variables.");
  }

  const payload = {
    src: arrayBufferToDataUrl(imageArrayBuffer, mimeType),
    formats: ["latex_styled", "text"]
  };

  const response = await withTimeout(
    (signal) =>
      fetch(MATHPIX_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          app_id: appId,
          app_key: appKey
        },
        body: JSON.stringify(payload),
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
    throw new Error("Mathpix request failed.");
  }

  const obj = (raw ?? {}) as Record<string, unknown>;
  const latex =
    (typeof obj.latex_styled === "string" && obj.latex_styled) ||
    (typeof obj.latex === "string" && obj.latex) ||
    (typeof obj.text === "string" && obj.text) ||
    "";

  if (!latex.trim()) {
    throw new Error("Mathpix returned empty OCR result.");
  }

  return {
    latex: latex.trim(),
    provider: "mathpix",
    raw
  };
};
