#!/bin/zsh
# ─────────────────────────────────────────────────────────────
# build.sh — "Build and run" for These Days.
#
# What it does, in order:
#   1. Compiles the Swift code (no Xcode needed, just Command Line Tools)
#   2. Wraps the program in a proper Mac app: build/These Days.app
#   3. Signs it locally ("ad-hoc": a free, Mac-only signature)
#   4. Quits any copy that's already running, then opens the new one
#
# Usage (in Terminal, inside the project folder):
#   ./build.sh            build and launch
#   ./build.sh --no-run   build only
#
# Note on Photos permission: macOS remembers permissions per app
# signature. An ad-hoc signature changes with every rebuild, so macOS
# may ask for Photos access again after you rebuild. That's expected.
# ─────────────────────────────────────────────────────────────
set -euo pipefail                      # stop at the first error

cd "$(dirname "$0")"                   # always run from the project folder

APP_NAME="These Days"
EXECUTABLE="TheseDays"
APP="build/$APP_NAME.app"

echo "▸ Compiling…"
swift build -c release --product "$EXECUTABLE"
BIN_DIR="$(swift build -c release --show-bin-path)"

echo "▸ Assembling $APP…"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$BIN_DIR/$EXECUTABLE"   "$APP/Contents/MacOS/$EXECUTABLE"
cp Support/Info.plist       "$APP/Contents/Info.plist"

echo "▸ Signing (ad-hoc)…"
codesign --force --sign - "$APP" >/dev/null

if [[ "${1:-}" == "--no-run" ]]; then
  echo "✓ Built $APP"
  exit 0
fi

echo "▸ Launching…"
pkill -x "$EXECUTABLE" 2>/dev/null && sleep 0.5 || true   # quit the old copy, if any
open "$APP"
echo "✓ These Days is running. Look for the cat in your menu bar."
