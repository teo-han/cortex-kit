#!/usr/bin/env bash
# test-adapters.sh — verify every adapter's tool-mapping.md covers all 12
# core actions defined in core/SKILLS.md.
#
# Cortex skills reference actions by their platform-agnostic name; each
# adapter must translate every one. A missing mapping means a skill that
# uses that action will break on that platform.
#
# Exit 0 = all adapters complete, 1 = any adapter missing actions.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

# The 12 core actions from core/SKILLS.md "Core Actions" table.
CORE_ACTIONS=(
  "read file"
  "create file"
  "edit file"
  "run shell"
  "search content"
  "find files"
  "dispatch subagent"
  "track tasks"
  "invoke skill"
  "ask user"
  "web fetch"
  "web search"
)

ADAPTERS=(pi opencode claude-code codex)
FAIL=0
PASS=0

echo "─── Adapter tool-mapping coverage (core/SKILLS.md actions) ───"

for platf in "${ADAPTERS[@]}"; do
  mapfile="adapters/$platf/tool-mapping.md"
  if [ ! -f "$mapfile" ]; then
    echo "❌ $platf: tool-mapping.md missing"
    FAIL=$((FAIL+1))
    continue
  fi
  missing=()
  for act in "${CORE_ACTIONS[@]}"; do
    if ! grep -q "\`$act\`" "$mapfile"; then
      missing+=("$act")
    fi
  done
  if [ "${#missing[@]}" -eq 0 ]; then
    echo "✅ $platf: all 12 core actions mapped"
    PASS=$((PASS+1))
  else
    echo "❌ $platf: missing ${#missing[@]} action(s): ${missing[*]}"
    FAIL=$((FAIL+1))
  fi
done

echo ""
echo "─── Adapter count ───"
echo "  PASS: $PASS   FAIL: $FAIL"
[ "$FAIL" -eq 0 ] && exit 0 || exit 1
