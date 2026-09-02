import io
import logging

from fastapi import FastAPI, File, Header, HTTPException, Request, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError

from app.config import settings
from app.ocr import create_ocr_provider
from app.security import verify_api_key

logger = logging.getLogger("latex_ocr_api")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

ALLOWED_MIME_TYPES = {"image/png", "image/jpeg", "image/webp"}
READ_CHUNK_BYTES = 1024 * 1024
# Multipart form overhead (boundary/headers) on top of the raw file bytes.
BODY_SIZE_MARGIN_BYTES = 64 * 1024

app = FastAPI(title="latex-ocr-api", version="0.1.0")
ocr_provider = None


@app.middleware("http")
async def limit_body_size(request: Request, call_next):
    if request.method == "POST":
        content_length = request.headers.get("content-length")
        if content_length is not None:
            try:
                length = int(content_length)
            except ValueError:
                length = None
            max_bytes = settings.max_image_mb * 1024 * 1024 + BODY_SIZE_MARGIN_BYTES
            if length is not None and length > max_bytes:
                return JSONResponse(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    content={"ok": False, "error": f"Image too large. Max {settings.max_image_mb}MB"},
                )
    return await call_next(request)


@app.on_event("startup")
def load_model() -> None:
    global ocr_provider
    logger.info("Loading OCR provider: %s", settings.ocr_provider)
    ocr_provider = create_ocr_provider()
    logger.info("OCR provider loaded")


@app.exception_handler(HTTPException)
async def http_exception_handler(_, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"ok": False, "error": str(exc.detail)})


@app.exception_handler(Exception)
async def unhandled_exception_handler(_, exc: Exception):
    logger.exception("Unhandled error: %s", exc)
    return JSONResponse(status_code=500, content={"ok": False, "error": "Internal server error"})


@app.get("/health")
def health():
    return {"ok": True, "model": settings.ocr_provider}


@app.post("/ocr")
async def ocr(image: UploadFile = File(...), x_api_key: str | None = Header(default=None, alias="X-API-Key")):
    verify_api_key(x_api_key)

    if image.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Unsupported image MIME type")

    max_bytes = settings.max_image_mb * 1024 * 1024
    buffer = bytearray()
    while True:
        chunk = await image.read(READ_CHUNK_BYTES)
        if not chunk:
            break
        buffer.extend(chunk)
        if len(buffer) > max_bytes:
            raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail=f"Image too large. Max {settings.max_image_mb}MB")
    data = bytes(buffer)

    try:
        pil_image = Image.open(io.BytesIO(data)).convert("RGB")
    except UnidentifiedImageError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid image file") from exc

    if ocr_provider is None:
        raise HTTPException(status_code=500, detail="OCR provider not initialized")

    try:
        latex = await run_in_threadpool(ocr_provider.recognize, pil_image)
    except Exception as exc:
        logger.exception("OCR failed: %s", exc)
        raise HTTPException(status_code=500, detail="OCR failed") from exc

    if not latex:
        raise HTTPException(status_code=500, detail="OCR returned empty result")

    return {
        "ok": True,
        "latex": latex,
        "provider": settings.ocr_provider,
        "raw": {"model": settings.ocr_provider}
    }
