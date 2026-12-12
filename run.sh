#!/usr/bin/env bash
# Mac, Linux and WSL. Usage: bash run.sh
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

command -v python3 >/dev/null || { echo "Python 3 was not found. Install Python 3.12 and try again."; exit 1; }
command -v npm >/dev/null || { echo "npm was not found. Install Node.js and try again."; exit 1; }

echo "=== Backend ==="
cd "$ROOT/backend"

# .venv-unix (with bin/) is the Unix equivalent of .venv on Windows
VENV=.venv
if [ -d .venv ] && [ ! -x .venv/bin/python ]; then VENV=.venv-unix; fi
if [ ! -x "$VENV/bin/python" ]; then
  echo "Creating the virtual environment in backend/$VENV ..."
  python3 -m venv "$VENV" || { echo "Could not create the virtual environment. On Ubuntu or WSL run: sudo apt install python3-venv"; exit 1; }
fi
"$VENV/bin/python" -m pip install -r requirements.txt
"$VENV/bin/python" -m uvicorn app:app --port 8000 &
BACKEND=$!
trap 'kill $BACKEND 2>/dev/null' EXIT INT TERM
echo "Backend starting (port 8000). On a new machine the first start downloads BiomedCLIP from Hugging Face (needs internet)."

echo "=== Frontend ==="
cd "$ROOT/frontend"
npm install
npm run dev -- --open