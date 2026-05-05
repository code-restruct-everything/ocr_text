ARG BASE_IMAGE=registry.cn-hangzhou.aliyuncs.com/hph_image/linux_amd64_python:3.11-slim
FROM ${BASE_IMAGE}

ARG APT_MIRROR=deb.debian.org
ARG APT_SECURITY_MIRROR=deb.debian.org
ARG PIP_INDEX_URL=https://pypi.org/simple
ARG PIP_TRUSTED_HOST=
ARG PRELOAD_PIX2TEXT_MODEL=1
ARG PIX2TEXT_MODEL_NAME=mfr-1.5
ARG PIX2TEXT_MODEL_BACKEND=onnx
ARG HTTP_PROXY=
ARG HTTPS_PROXY=
ARG ALL_PROXY=
ARG NO_PROXY=

ENV PYTHONDONTWRITEBYTECODE=1 \
  PYTHONUNBUFFERED=1 \
  DEBIAN_FRONTEND=noninteractive \
  PIP_INDEX_URL=${PIP_INDEX_URL}

# Use mirror-aware apt configuration (supports both deb822 and legacy sources format).
RUN set -eux; \
    export HTTP_PROXY="${HTTP_PROXY}" HTTPS_PROXY="${HTTPS_PROXY}" ALL_PROXY="${ALL_PROXY}" NO_PROXY="${NO_PROXY}" http_proxy="${HTTP_PROXY}" https_proxy="${HTTPS_PROXY}" all_proxy="${ALL_PROXY}" no_proxy="${NO_PROXY}"; \
    if [ -f /etc/apt/sources.list.d/debian.sources ]; then \
      sed -i "s|http://deb.debian.org|https://${APT_MIRROR}|g; s|http://security.debian.org|https://${APT_SECURITY_MIRROR}|g" /etc/apt/sources.list.d/debian.sources; \
    fi; \
  if [ -f /etc/apt/sources.list ]; then \
  sed -i "s|http://deb.debian.org/debian|https://${APT_MIRROR}/debian|g; s|http://security.debian.org/debian-security|https://${APT_SECURITY_MIRROR}/debian-security|g" /etc/apt/sources.list; \
  fi; \
  apt-get update; \
  apt-get install -y --no-install-recommends \
  libgl1 \
  libglib2.0-0; \
  rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt ./
RUN set -eux; \
    export HTTP_PROXY="${HTTP_PROXY}" HTTPS_PROXY="${HTTPS_PROXY}" ALL_PROXY="${ALL_PROXY}" NO_PROXY="${NO_PROXY}" http_proxy="${HTTP_PROXY}" https_proxy="${HTTPS_PROXY}" all_proxy="${ALL_PROXY}" no_proxy="${NO_PROXY}"; \
    python -m pip install --upgrade pip; \
    if [ -n "${PIP_TRUSTED_HOST}" ]; then \
      python -m pip config set global.trusted-host "${PIP_TRUSTED_HOST}"; \
    fi; \
  python -m pip install --no-cache-dir -r requirements.txt

# Pre-download Pix2Text model files at build time to avoid runtime cold-download.
RUN set -eux; \
    if [ "${PRELOAD_PIX2TEXT_MODEL}" = "1" ]; then \
      export HTTP_PROXY="${HTTP_PROXY}" HTTPS_PROXY="${HTTPS_PROXY}" ALL_PROXY="${ALL_PROXY}" NO_PROXY="${NO_PROXY}" http_proxy="${HTTP_PROXY}" https_proxy="${HTTPS_PROXY}" all_proxy="${ALL_PROXY}" no_proxy="${NO_PROXY}"; \
      python -c "from pix2text import LatexOCR; LatexOCR(model_name='${PIX2TEXT_MODEL_NAME}', model_backend='${PIX2TEXT_MODEL_BACKEND}'); print('Pix2Text model preloaded during image build.')"; \
    else \
      echo "Skip Pix2Text model preload (PRELOAD_PIX2TEXT_MODEL=${PRELOAD_PIX2TEXT_MODEL})."; \
    fi

COPY app ./app

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
