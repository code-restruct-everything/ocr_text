from __future__ import annotations

from PIL import Image
from pix2text import LatexOCR

from app.config import settings


class Pix2TextProvider:
    def __init__(self) -> None:
        device = settings.ocr_device.strip().lower()
        if device in {"", "auto", "none"}:
            device = None
        self.model = LatexOCR(
            model_name=settings.ocr_model_name,
            model_backend=settings.ocr_model_backend,
            device=device,
        )

    def recognize(self, image: Image.Image) -> str:
        result = self.model.recognize(image)
        latex = self._extract_latex(result)
        if not isinstance(latex, str):
            raise RuntimeError("Pix2Text returned non-string output")
        return latex.strip()

    @staticmethod
    def _extract_latex(result: object) -> str:
        if isinstance(result, str):
            return result
        if isinstance(result, dict):
            candidate = result.get("text")
            if isinstance(candidate, str):
                return candidate
        if isinstance(result, list) and result:
            first = result[0]
            if isinstance(first, dict):
                candidate = first.get("text")
                if isinstance(candidate, str):
                    return candidate
            if isinstance(first, str):
                return first
        return ""
