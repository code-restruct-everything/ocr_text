from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    ocr_api_key: str = ""
    max_image_mb: int = 5
    ocr_provider: str = "pix2text"
    ocr_device: str = "auto"
    ocr_model_name: str = "mfr-1.5"
    ocr_model_backend: str = "onnx"


settings = Settings()
