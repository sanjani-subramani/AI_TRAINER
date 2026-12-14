#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")/.."
project_dir="$PWD"
python="$project_dir/.venv/bin/python"
database="$project_dir/apps/api/kcpl_training.db"
web_url="http://127.0.0.1:5173"
pids=()

cleanup() {
  if [[ -n "${pids[0]:-}" ]]; then
    kill "${pids[@]}" 2>/dev/null || true
    wait "${pids[@]}" 2>/dev/null || true
  fi
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

if ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  echo "Install Node.js 20 or newer before starting the trainer."
  exit 1
fi

if [[ ! -x "$python" ]]; then
  if command -v python3.12 >/dev/null; then
    python3.12 -m venv .venv
  else
    python3 -m venv .venv
  fi
fi

"$python" - <<'PY'
import socket
import sys

for port in (5173, 8000, 8100):
    with socket.socket() as listener:
        listener.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            listener.bind(("127.0.0.1", port))
            listener.listen(1)
        except OSError as error:
            sys.exit(f"Cannot start the trainer on localhost port {port}: {error.strerror}")
PY

dependency_stamp=".venv/.kcpl-dependencies"
if [[ ! -f "$dependency_stamp" || apps/api/requirements.txt -nt "$dependency_stamp" ||
      apps/ai/requirements.txt -nt "$dependency_stamp" ]]; then
  "$python" -m pip install -r apps/api/requirements.txt -r apps/ai/requirements.txt
  touch "$dependency_stamp"
fi

if [[ ! -x apps/web/node_modules/.bin/vite || apps/web/package-lock.json -nt apps/web/node_modules/.bin/vite ]]; then
  npm --prefix apps/web ci --no-audit --no-fund
fi

export DATABASE_URL="sqlite:///$database"
export AI_SERVICE_URL="http://127.0.0.1:8100"
unset ALL_PROXY all_proxy HTTP_PROXY http_proxy HTTPS_PROXY https_proxy

if [[ ! -f "$database" ]]; then
  (cd apps/api && "$python" -m app.manage init)
fi

(cd apps/api && exec "$python" -m uvicorn app.main:app --host 127.0.0.1 --port 8000) &
pids+=("$!")
(cd apps/ai && LLM_MODEL= STT_ENGINE=browser exec "$python" -m uvicorn app.main:app --host 127.0.0.1 --port 8100) &
pids+=("$!")
(cd apps/web && VITE_API_BASE_URL= VITE_API_PROXY_TARGET=http://127.0.0.1:8000 \
  exec node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort) &
pids+=("$!")

for ((attempt=0; attempt<60; attempt++)); do
  if curl -fs --max-time 1 "$web_url/actuator/health" >/dev/null &&
     curl -fs --max-time 1 http://127.0.0.1:8100/health >/dev/null &&
     curl -fs --max-time 1 "$web_url/login" >/dev/null; then
    echo "AI Trainer is ready at $web_url. Keep this window open while testing."
    if ! open "$web_url" 2>/dev/null; then
      echo "Open $web_url in your browser."
    fi
    wait
    exit
  fi
  for pid in "${pids[@]}"; do
    if ! kill -0 "$pid" 2>/dev/null; then
      echo "A trainer service exited during startup. See the error above."
      exit 1
    fi
  done
  sleep 1
done

echo "The AI Trainer did not become ready. See the startup logs above."
exit 1
