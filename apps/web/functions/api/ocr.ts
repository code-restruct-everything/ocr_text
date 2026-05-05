import { errorResponse, jsonResponse, withTimeout } from "../_lib/http";
import { runOcr, type Env } from "../_lib/ocr";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function isMultipart(request: Request): boolean {
  const contentType = request.headers.get("content-type") || "";
  return contentType.toLowerCase().includes("multipart/form-data");
}

export const onRequestOptions: PagesFunction<Env> = async () => {
  return new Response(null, {
    status: 204,
    headers: {
      Allow: "POST, OPTIONS"
    }
  });
};

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    if (!isMultipart(context.request)) {
      return errorResponse("仅支持 multipart/form-data 请求。", 415);
    }

    const formData = await context.request.formData();
    const image = formData.get("image");

    if (!(image instanceof File)) {
      return errorResponse("缺少 image 文件字段。", 400);
    }

    if (!ALLOWED_MIME_TYPES.has(image.type)) {
      return errorResponse("不支持的图片格式，仅支持 PNG/JPEG/WebP。", 415);
    }

    if (image.size > MAX_IMAGE_BYTES) {
      return errorResponse("图片过大，最大 5MB。", 413);
    }

    const imageArrayBuffer = await image.arrayBuffer();
    const result = await withTimeout(
      () =>
        runOcr({
          image,
          imageArrayBuffer,
          mimeType: image.type,
          env: context.env
        }),
      30000
    );

    return jsonResponse({
      ok: true,
      latex: result.latex,
      provider: result.provider,
      raw: result.raw ?? {}
    });
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError" ? "OCR 请求超时，请稍后重试。" : "OCR 识别失败，请稍后重试。";
    return errorResponse(message, 500);
  }
};

export const onRequest: PagesFunction<Env> = async (context) => {
  if (context.request.method === "OPTIONS") {
    return onRequestOptions(context);
  }
  if (context.request.method !== "POST") {
    return jsonResponse(
      {
        ok: false,
        error: "Method Not Allowed"
      },
      {
        status: 405,
        headers: {
          Allow: "POST, OPTIONS"
        }
      }
    );
  }
  return onRequestPost(context);
};
