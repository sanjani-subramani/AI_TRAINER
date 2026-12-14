#!/bin/bash
# macOS version of start-all.ps1. Run:  bash scripts/start-mac.sh
# Starts Ollama (if installed and not already running), the API, the AI service and the web app.
# Press Ctrl+C to stop what this script started.
root="$(cd "$(dirname "$0")/.." && pwd)"
py="$root/.venv/bin/python"
ollama="$(command -v ollama || echo "$HOME/.local/ollama/ollama")"

[ -x "$py" ] || { echo "No .venv found in $root"; exit 1; }
[ -f "$root/apps/api/kcpl_training.db" ] || { echo "No practice database. In apps/api run: ../../.venv/bin/python -m app.manage init"; exit 1; }

for port in 8000 8100 5173; do
  if lsof -nP -iTCP:$port -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Port $port is already in use. The app may already be running: http://localhost:5173"
    exit 1
  fi
done

pids=""
trap 'kill $pids 2>/dev/null' EXIT
trap 'exit 0' INT TERM

if [ -x "$ollama" ]; then
  if ! curl -s -m 2 http://127.0.0.1:11434/api/tags >/dev/null; then
    "$ollama" serve >"${TMPDIR:-/tmp}/kcpl-ollama.log" 2>&1 &
    pids="$pids $!"
  fi
else
  echo "Ollama not found: practice customers will use scripted lines."
fi

(cd "$root/apps/api" && exec "$py" -m uvicorn app.main:app --port 8000) & pids="$pids $!"
(cd "$root/apps/ai" && exec "$py" -m uvicorn app.main:app --port 8100) & pids="$pids $!"
(cd "$root/apps/web" && exec node node_modules/vite/bin/vite.js --port 5173 --strictPort) & pids="$pids $!"

i=0
while [ $i -lt 60 ] && ! curl -s -m 2 http://localhost:5173 >/dev/null; do sleep 1; i=$((i+1)); done
open http://localhost:5173
echo "Open http://localhost:5173  (Ctrl+C here to stop)"
wait
