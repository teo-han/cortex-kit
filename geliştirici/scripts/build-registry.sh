#!/usr/bin/env bash
# build-registry.sh — F-23 / N7 — generate .cortex/skill-registry.json.
#
# Wrapper that invokes the JS implementation in lib/build-registry.cjs
# (kept in JS so the YAML-frontmatter parsing is robust; bash sed is brittle).
#
# Generated, NEVER hand-maintained — a hand-written registry drifts from the
# SKILL.md source; a CI generator cannot (audit: generated > hand).
#
# Output: .cortex/skill-registry.json (git-ignored; regenerated at CI).
# Exit 0 on success, 1 on node error / missing skills/.
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

if [ ! -d skills ]; then
  echo "  ❌ no skills/ directory at $ROOT_DIR" >&2
  exit 1
fi

node "$SCRIPT_DIR/lib/build-registry.cjs" "$@"
rc=$?
[ "$rc" -eq 0 ] && exit 0 || { echo "  ❌ build-registry.js failed (exit $rc)" >&2; exit 1; }