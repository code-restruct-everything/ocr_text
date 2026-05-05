import secrets

from fastapi import HTTPException, status

from app.config import settings


def verify_api_key(x_api_key: str | None) -> None:
    if not settings.ocr_api_key:
        return

    if not x_api_key or not secrets.compare_digest(x_api_key, settings.ocr_api_key):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")
