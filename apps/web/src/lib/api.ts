export async function recognizeFormula(image: File): Promise<{
  latex: string;
  provider: string;
  raw?: unknown;
}> {
  const formData = new FormData();
  formData.append("image", image);

  let response: Response;
  try {
    response = await fetch("/api/ocr", {
      method: "POST",
      body: formData
    });
  } catch {
    throw new Error("Network error. Please check your connection and retry.");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Invalid server response format.");
  }

  if (!response.ok) {
    const error = typeof payload === "object" && payload && "error" in payload ? (payload as { error?: string }).error : undefined;
    throw new Error(error || "Recognition failed. Please retry.");
  }

  if (!payload || typeof payload !== "object" || !("ok" in payload) || !("latex" in payload) || !("provider" in payload)) {
    throw new Error("Incomplete response data from server.", {
      cause: payload
    });
  }

  const result = payload as { ok: boolean; latex: string; provider: string; raw?: unknown };
  if (!result.ok) {
    throw new Error("Recognition failed. Please retry.");
  }

  return {
    latex: result.latex,
    provider: result.provider,
    raw: result.raw
  };
}
