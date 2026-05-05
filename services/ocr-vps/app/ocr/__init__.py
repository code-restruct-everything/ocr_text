from app.config import settings
from app.ocr.pix2text_provider import Pix2TextProvider


def create_ocr_provider():
    provider_name = settings.ocr_provider.lower().strip()
    if provider_name not in {"pix2text", "pix2text_onnx", "pix2text-onnx"}:
        raise RuntimeError(f"Unsupported OCR_PROVIDER: {settings.ocr_provider}")
    return Pix2TextProvider()
