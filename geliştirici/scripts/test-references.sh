#!/usr/bin/env bash
# test-references.sh — verify that file references inside .md docs resolve.
#
# Scans every .md file for references to other repo paths and checks they
# exist. Distinguishes:
#   - mandatory refs (skills/.../SKILL.md, guidance/...md, personas/...md,
#     agents/...md, rules/...md, docs/...md) — must exist
#   - conditional/example refs (thoughts/shared/<timestamped>.md,
#     "if present", docs/<example>.md) — skipped, runtime/example only
#
# Exit 0 = no broken mandatory refs, 1 = broken refs found.
set -uo pipefail

# Force C locale — Turkish (tr_TR.UTF-8) collation breaks [a-z] ranges
# (the letter 'i' is outside [a-z] in Turkish). Without this, -E grep
# silently misses paths containing 'i' on Turkish systems.
export LC_ALL=C

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

BROKEN=0
CHECKED=0
SKIPPED=0

echo "─── Reference integrity (mandatory paths only) ───"

# Collect every .md file's references to repo-internal paths.
# Patterns: `skills/foo/SKILL.md`, `guidance/foo.md`, `personas/foo.md`,
# `agents/foo.md`, `rules/foo.md`, `docs/foo.md`, `core/foo.md`,
# `adapters/foo/...`, `thoughts/templates/foo.md`, `knowledge/foo.md`.
while IFS=: read -r file line; do
  # Extract the path token from the line (greedy match for a repo path).
  # Use word boundaries to avoid matching .js inside .json, etc.
  ref=$(echo "$line" | grep -oP '(?<![A-Za-z0-9_-])(thoughts/shared/guidance|skills|guidance|personas|agents|rules|docs|core|adapters|knowledge|hooks|geliştirici|scripts|bin|\.agents|\.opencode|\.claude-plugin|\.codex-plugin|\.github)/[A-Za-z0-9_./-]+\.(md|mjs|js|ts|sh|json|cjs|yaml|yml|cmd|ps1)\b' | head -1)
  [ -z "$ref" ] && continue
  CHECKED=$((CHECKED+1))

  # Skip runtime/example refs:
  #  - thoughts/shared/<timestamped or placeholder> artifacts (created at runtime)
  #  - thoughts/shared/current-task.md / open-questions.md (runtime)
  #  - thoughts/shared/{audits,incidents,reviews,plans,designs,research}/<slug>.md (runtime)
  #  - docs/<example>.md when the source is an agent/skill giving an example
  case "$ref" in
    thoughts/shared/*)
      SKIPPED=$((SKIPPED+1))
      continue
      ;;
    thoughts/templates/*)
      # templates are mandatory — they ship with the repo
      ;;
  esac

  # F-01 — Skip refs that are part of a .cortex/ generated output path.
  # annotate-guidance generates .cortex/guidance/architecture.md at runtime;
  # it is not a committed repo file. Without this guard, test-references
  # flags it as broken on every CI run (P-CI-FALSE-POSITIVE).
  if echo "$line" | grep -qE '\.cortex/[^[:space:]]*'"$ref"; then
    SKIPPED=$((SKIPPED+1))
    continue
  fi

  # Skip docs/ and .github/ refs that are clearly examples or conditional.
  # Heuristic: such a ref is considered example/conditional if:
  #   - the source file is an agent, skill, or persona (illustrative
  #     examples -- personas in particular show CI/config snippets with a
  #     "# path/to/file" comment that isn't a real repo path), OR
  #   - the surrounding line contains "if present", "example", "e.g.",
  #     "such as", or a backtick-quoted example token.
  case "$ref" in
    docs/*|.github/*)
      if [ ! -e "$ref" ]; then
        case "$file" in
          ./agents/*|./skills/*|./personas/*|agents/*|skills/*|personas/*)
            SKIPPED=$((SKIPPED+1))
            continue
            ;;
        esac
        # Conditional ref check: look at the original line for cues.
        if echo "$line" | grep -qiE 'if present|or .?docs/|example|e\.g\.|such as|illustrative'; then
          SKIPPED=$((SKIPPED+1))
          continue
        fi
      fi
      ;;
  esac

  # Skip backtick-quoted example paths that are clearly placeholders
  # (contain <...> or YYYY-MM-DD or <slug> or <topic>).
  if echo "$line" | grep -qE "<$ref|${ref}.*<|YYYY-MM-DD|<slug>|<topic>|<feature"; then
    SKIPPED=$((SKIPPED+1))
    continue
  fi

  if [ ! -e "$ref" ]; then
    echo "❌ BROKEN: $file → $ref"
    BROKEN=$((BROKEN+1))
  fi
done < <(grep -rnE '(thoughts/shared/guidance|skills|guidance|personas|agents|rules|docs|core|adapters|knowledge|hooks|geliştirici|scripts|bin|\.agents|\.opencode|\.claude-plugin|\.codex-plugin|\.github)/[A-Za-z0-9_./-]+\.(md|mjs|js|ts|sh|json|cjs|yaml|yml|cmd|ps1)\b' . \
  --include="*.md" --exclude-dir=".git" --exclude-dir="node_modules" --exclude-dir="test" \
  --exclude="cortex-kit-*-v[0-9]*.md" --exclude="*-findings-v[0-9]*.md" --exclude="cortex-kit-g-series-fixes.md" \
  --exclude="audit-phase-*.md" --exclude="karpathy-*.md" --exclude="cortex-kit-karpathy-*.md" 2>/dev/null)

echo ""
echo "─── Drift guard (F-10): GLOSSARY ↔ workflow-router risk-override cross-ref ───"
if grep -q "Risk≥70\|Risk >= 70" core/GLOSSARY.md; then
  echo "  ✅ GLOSSARY Composite Score cross-refs the Risk≥70 override"
else
  echo "  ⚠️  WARN: GLOSSARY missing risk-override cross-ref (drift from workflow-router.md)"
fi

echo "─── Reference summary ───"
echo "  checked: $CHECKED   skipped (runtime/example): $SKIPPED   broken: $BROKEN"
[ "$BROKEN" -eq 0 ] && { echo "  ✅ No broken mandatory references"; exit 0; }
echo "  ❌ Broken references found"
exit 1
