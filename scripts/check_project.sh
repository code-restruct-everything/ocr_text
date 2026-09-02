#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

echo "== environment =="
printf 'shell=%s\n' "${SHELL:-unknown}"
printf 'project=%s\n' "$PWD"
podman --version

echo "== required files =="
[ -f README.md ]
[ -f .gitignore ]
[ -f services/ocr-vps/.env.example ]
[ -f services/ocr-vps/.env.build.example ]
[ -f services/ocr-vps/Containerfile ]
[ -f services/ocr-vps/build.sh ]
[ -f quadlet/latex-ocr-api.container ]
[ -f ops/README.md ]
[ -f ops/service.manifest.json ]
[ -f scripts/check_project.sh ]

echo "== manifest JSON =="
python3 -m json.tool ops/service.manifest.json >/dev/null

echo "== deployment invariants =="
rg -q '^PublishPort=127\.0\.0\.1:8000:8000$' quadlet/latex-ocr-api.container
rg -q '^EnvironmentFile=/home/hupenghui/Documents/ocr_text/services/ocr-vps/\.env$' quadlet/latex-ocr-api.container
rg -q '^ARG HF_ENDPOINT' services/ocr-vps/Containerfile
rg -q 'HF_ENDPOINT="\$\{HF_ENDPOINT\}"' services/ocr-vps/Containerfile
# build.sh must tag the built image to match Quadlet's Image=, otherwise
# systemd start fails with "no such image".
rg -q -- '-t localhost/latex-ocr-api:latest' services/ocr-vps/build.sh

echo "== gitignore coverage =="
rg -q '^services/ocr-vps/\.env$' .gitignore || echo "WARNING: services/ocr-vps/.env not in .gitignore"
rg -q '^services/ocr-vps/\.env\.build$' .gitignore || echo "WARNING: services/ocr-vps/.env.build not in .gitignore"
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git check-ignore --no-index -q services/ocr-vps/.env || echo "WARNING: .env not covered by gitignore"
  git check-ignore --no-index -q services/ocr-vps/.env.build || echo "WARNING: .env.build not covered by gitignore"
fi

echo "== sensitive manifest scan =="
if rg -n -i '(passwd=|private_key|apikey=|api_key=|access_key=|refresh_token|client_secret|tunnel_token)' \
  ops/service.manifest.json; then
  echo "sensitive-looking field found in manifest"
  exit 1
fi

echo "== local port check =="
if ss -ltn | rg -q '127\.0\.0\.1:8000\b|\[::1\]:8000\b|0\.0\.0\.0:8000\b|\[::\]:8000\b'; then
  echo "notice: port 8000 is currently in use"
else
  echo "port 8000 is available"
fi

echo "OK"
