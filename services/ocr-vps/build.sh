#!/usr/bin/env bash
# Build the latex-ocr-api image with plain `podman build` — no docker-compose /
# podman-compose dependency. Run with `sudo` to build into root storage (needed
# for the root Quadlet service), or without `sudo` for a rootless build.
set -euo pipefail
cd "$(dirname "$0")"

if [ -f .env.build ]; then
  set -a
  # shellcheck disable=SC1091
  source .env.build
  set +a
fi

podman build \
  -t localhost/latex-ocr-api:latest \
  -f Containerfile \
  --build-arg BASE_IMAGE="${BASE_IMAGE:-python:3.11-slim}" \
  --build-arg APT_MIRROR="${APT_MIRROR:-deb.debian.org}" \
  --build-arg APT_SECURITY_MIRROR="${APT_SECURITY_MIRROR:-deb.debian.org}" \
  --build-arg PIP_INDEX_URL="${PIP_INDEX_URL:-https://pypi.org/simple}" \
  --build-arg PIP_TRUSTED_HOST="${PIP_TRUSTED_HOST:-}" \
  --build-arg PRELOAD_PIX2TEXT_MODEL="${PRELOAD_PIX2TEXT_MODEL:-1}" \
  --build-arg PIX2TEXT_MODEL_NAME="${PIX2TEXT_MODEL_NAME:-mfr-1.5}" \
  --build-arg PIX2TEXT_MODEL_BACKEND="${PIX2TEXT_MODEL_BACKEND:-onnx}" \
  --build-arg HF_ENDPOINT="${HF_ENDPOINT:-}" \
  --build-arg HTTP_PROXY="${HTTP_PROXY:-}" \
  --build-arg HTTPS_PROXY="${HTTPS_PROXY:-}" \
  --build-arg ALL_PROXY="${ALL_PROXY:-}" \
  --build-arg NO_PROXY="${NO_PROXY:-}" \
  .

echo "Built localhost/latex-ocr-api:latest"
