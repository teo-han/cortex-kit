#!/usr/bin/env bash
# test-hooks.sh — smoke test for hooks and shell scripts.
#
# 1. JS hooks: `node -c` syntax check (parse without executing).
# 2. Shell hooks/scripts: `bash -n` syntax check.
# 3. PowerShell statusline: present + non-empty (cannot syntax-check ps1
#    without pwsh; if pwsh is available, run `pwsh -NoProfile -Command
#    $null = [System.Management.Automation.PSParser]::Tokenize(...)` ).
#
# Exit 0 = all syntax checks pass, 1 = any fail.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

PASS=0
FAIL=0

echo "─── JS hook syntax (node -c) ───"
if command -v node >/dev/null 2>&1; then
  for f in hooks/*.js hooks/*.cjs; do
    [ -f "$f" ] || continue
    if node -c "$f" 2>/dev/null; then
      echo "  ✅ $f"
      PASS=$((PASS+1))
    else
      echo "  ❌ $f — syntax error"
      node -c "$f"
      FAIL=$((FAIL+1))
    fi
  done
else
  echo "  ⚠️  node not found, skipping JS syntax checks"
fi

echo ""
echo "─── Shell script syntax (bash -n) ───"
for f in hooks/*.sh scripts/*.sh "$SCRIPT_DIR"/*.sh; do
  [ -f "$f" ] || continue
  if bash -n "$f" 2>/dev/null; then
    echo "  ✅ $f"
    PASS=$((PASS+1))
  else
    echo "  ❌ $f — syntax error"
    bash -n "$f"
    FAIL=$((FAIL+1))
  fi
done

echo ""
echo "─── PowerShell statusline ───"
PS1="hooks/ponytail-statusline.ps1"
if [ -f "$PS1" ]; then
  if command -v pwsh >/dev/null 2>&1; then
    if pwsh -NoProfile -Command "
        \$tokens = \$null
        \$null = [System.Management.Automation.Language.Parser]::ParseFile('$PS1', [ref]\$tokens, [ref]\$null)
        exit 0
      " 2>/dev/null; then
      echo "  ✅ $PS1 (pwsh parse ok)"
      PASS=$((PASS+1))
    else
      echo "  ❌ $PS1 — pwsh parse error"
      FAIL=$((FAIL+1))
    fi
  else
    # No pwsh — just confirm file is non-empty and present.
    if [ -s "$PS1" ]; then
      echo "  ⚠️  $PS1 present + non-empty (pwsh not available to syntax-check)"
      PASS=$((PASS+1))
    else
      echo "  ❌ $PS1 empty"
      FAIL=$((FAIL+1))
    fi
  fi
else
  echo "  ⚠️  $PS1 not found (optional)"
fi

echo ""
echo "─── Hook JSON configs present ───"
for f in hooks/claude-codex-hooks.json hooks/copilot-hooks.json; do
  if [ -f "$f" ] && [ -s "$f" ]; then
    if command -v node >/dev/null 2>&1; then
      if node -e "JSON.parse(require('fs').readFileSync('$f','utf8'))" 2>/dev/null; then
        echo "  ✅ $f (valid JSON)"
        PASS=$((PASS+1))
      else
        echo "  ❌ $f — invalid JSON"
        FAIL=$((FAIL+1))
      fi
    else
      echo "  ✅ $f present (non-empty)"
      PASS=$((PASS+1))
    fi
  else
    echo "  ❌ $f missing or empty"
    FAIL=$((FAIL+1))
  fi
done

echo ""
echo "─── Hook smoke summary ───"
echo "  PASS: $PASS   FAIL: $FAIL"
[ "$FAIL" -eq 0 ] && exit 0 || exit 1
