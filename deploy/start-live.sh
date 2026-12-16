#!/usr/bin/env bash
set -euo pipefail

# Lightweight production-parity live runner for local Mac / Linux testing:
# builds the real production bundle (VITE_USE_MOCK=false) on :3000 and serves
# Django with real migrations & real database on 127.0.0.1:8000 (proxied by Vite preview).

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$(cd "$SCRIPT_DIR/../Tribe" && pwd)"
BACKEND_DIR="${BACKEND_DIR:-$(cd "$SCRIPT_DIR/../../Backend" && pwd)}"

if [ ! -d "$BACKEND_DIR/.venv" ]; then
  echo "Missing Backend .venv at $BACKEND_DIR/.venv"
  exit 1
fi

echo "==> Running Django migrations..."
(cd "$BACKEND_DIR" && .venv/bin/python manage.py migrate --noinput)

echo "==> Building real production Frontend bundle (VITE_USE_MOCK=false)..."
(cd "$FRONTEND_DIR" && VITE_USE_MOCK=false VITE_API_URL="" npm run build)

cleanup() {
  echo ""
  echo "==> Stopping Tribe servers..."
  kill "${BE_PID:-}" "${FE_PID:-}" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "==> Starting Backend on http://127.0.0.1:8000 ..."
(cd "$BACKEND_DIR" && exec .venv/bin/python manage.py runserver 127.0.0.1:8000 --noreload) &
BE_PID=$!

echo "==> Starting Frontend preview on http://localhost:3000 ..."
(cd "$FRONTEND_DIR" && exec npx vite preview --host 127.0.0.1 --port 3000 --strictPort) &
FE_PID=$!

echo ""
echo "Tribe live-mode ready:"
echo "  Frontend: http://localhost:3000"
echo "  Backend : http://127.0.0.1:8000"
echo "Press Ctrl+C to stop both servers."
wait
