#!/usr/bin/env bash
# install.sh — one-command cortex install from GitHub.
#
#   curl -fsSL https://raw.githubusercontent.com/teo-han/cortex-kit/main/scripts/install.sh | sh
#   (or: bash scripts/install.sh)
#
# Clones (or updates) the cortex repo to a stable location, then runs
# `cortex-kit setup` to auto-detect and configure every CLI/IDE on PATH. Safe to
# re-run — it updates an existing clone instead of erroring.
set -euo pipefail

REPO_URL="https://github.com/teo-han/cortex-kit.git"
INSTALL_DIR="${CORTEX_HOME:-$HOME/.cortex-kit}"

err()  { printf 'cortex: %s\n' "$*" >&2; }
say()  { printf 'cortex: %s\n' "$*"; }

need() {
  command -v "$1" >/dev/null 2>&1 || { err "required command not found: $1"; exit 1; }
}
need git
need node

# 1. Clone or update the repo to a stable directory.
if [ -d "$INSTALL_DIR/.git" ]; then
  say "updating existing clone at $INSTALL_DIR"
  git -C "$INSTALL_DIR" fetch --quiet origin
  git -C "$INSTALL_DIR" reset --quiet --hard origin/$(git -C "$INSTALL_DIR" rev-parse --abbrev-ref HEAD)
else
  say "cloning cortex to $INSTALL_DIR"
  mkdir -p "$(dirname "$INSTALL_DIR")"
  rm -rf "$INSTALL_DIR"
  git clone --quiet "$REPO_URL" "$INSTALL_DIR"
fi

# 2. Run the setup CLI — auto-detects and configures every platform on PATH.
say "running cortex-kit setup (auto-detect platforms)"
( cd "$INSTALL_DIR" && node bin/cortex.mjs setup "$@" ) || {
  err "cortex-kit setup failed; see messages above."
  err "you can retry per-platform:  cortex-kit setup --platform <opencode|pi|codex|claude-code|cursor|vscode|antigravity>"
  exit 1
}

# 3. Make the `cortex-kit` CLI available on PATH (optional convenience symlink).
BIN_LINK="$HOME/.local/bin/cortex-kit"
if [ -d "$HOME/.local/bin" ] && [ -w "$HOME/.local/bin" ]; then
  ln -sf "$INSTALL_DIR/bin/cortex.mjs" "$BIN_LINK"
  say "linked \`cortex-kit\` to $BIN_LINK (run \`cortex-kit status\` to verify)"
else
  say "to use the \`cortex-kit\` CLI directly, add this to your PATH or alias it:"
  say "  $INSTALL_DIR/bin/cortex.mjs"
fi

say "done. cortex-kit is installed at $INSTALL_DIR"
say "next: cd into your project and run  cortex-kit init"
