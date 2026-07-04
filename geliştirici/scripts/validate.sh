#!/usr/bin/env bash
# validate.sh — Cortex-Kit structural + reference + chain + smoke validation.
#
# Automates the Faz 12 manual checks plus dispatches the sub-suite scripts.
# Exit 0 = all pass, 1 = any fail. Designed to run from the repo root and
# in CI (GitHub Actions).
#
# Lives under geliştirici/scripts/ (developer-facing). Resolves repo root
# two levels up.
#
# Usage:
#   bash geliştirici/scripts/validate.sh
#   bash geliştirici/scripts/validate.sh --quiet   # only print failures
set -uo pipefail

# Resolve repo root from script location (geliştirici/scripts/ → repo root).
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$ROOT_DIR"

QUIET=0
[ "${1:-}" = "--quiet" ] && QUIET=1

PASS=0
FAIL=0
FAILMSGS=()

# check <actual> <expected> <label>
# Equality check. On mismatch, records a failure.
check() {
  local actual="$1" expected="$2" label="$3"
  if [ "$actual" = "$expected" ]; then
    [ "$QUIET" = 0 ] && echo "✅ $label (got: $actual)"
    PASS=$((PASS+1))
  else
    echo "❌ $label — expected: $expected, got: $actual"
    FAIL=$((FAIL+1))
    FAILMSGS+=("$label")
  fi
}

# check_ge <actual> <min> <label>
# actual >= min check (for "at least one hit" assertions).
check_ge() {
  local actual="$1" min="$2" label="$3"
  if [ "$actual" -ge "$min" ]; then
    [ "$QUIET" = 0 ] && echo "✅ $label (got: $actual, min: $min)"
    PASS=$((PASS+1))
  else
    echo "❌ $label — expected >= $min, got: $actual"
    FAIL=$((FAIL+1))
    FAILMSGS+=("$label")
  fi
}

echo "============================================"
echo "  Cortex-Kit Validation Suite"
echo "============================================"
echo ""

# ─── 12.1 — Vibe .agent/ path rewrite complete ───
# Note: exclude test/ (the test docs describe the checks themselves and
# legitimately mention ".agent/" in prose explaining what 12.1 verifies) and
# audit-phase-*.md (these paste validate.sh's own raw output per the audit's
# anti-fabrication protocol, which quotes this check's own label text).
AGENT_REFS=$(grep -r "\.agent/" . \
  --include="*.md" --include="*.js" --include="*.json" --include="*.mjs" \
  --exclude-dir=".git" --exclude-dir="node_modules" --exclude-dir="test" \
  --exclude="audit-phase-*.md" 2>/dev/null | wc -l | tr -d ' ')
check "$AGENT_REFS" "0" "12.1  Vibe .agent/ path rewrite complete"

# ─── 12.2 — adapters path consolidated (no guidance/adapters) ───
GA_REFS=$(grep -r "guidance/adapters" . --include="*.md" \
  --exclude-dir=".git" --exclude-dir="test" --exclude="audit-phase-*.md" 2>/dev/null | wc -l | tr -d ' ')
check "$GA_REFS" "0" "12.2  adapters path consolidated (no guidance/adapters)"

# ─── 12.5 — persona-routing hooked into orchestrator ───
PR_HITS=$(grep -c "persona-routing\|Recommended Personas" guidance/orchestrator.md 2>/dev/null || echo 0)
check_ge "$PR_HITS" "1" "12.5  persona-routing referenced in orchestrator.md"

# ─── 12.6 — code-minimalism hook in implement + sdd implementer ───
CM_IMPL=$(grep -c "code-minimalism" skills/implement/SKILL.md 2>/dev/null || echo 0)
check_ge "$CM_IMPL" "1" "12.6a code-minimalism hook in skills/implement/SKILL.md"
CM_SDD=$(grep -c "code-minimalism" skills/subagent-driven-development/implementer-prompt.md 2>/dev/null || echo 0)
check_ge "$CM_SDD" "1" "12.6b code-minimalism hook in sdd/implementer-prompt.md"
[ -f rules/code-minimalism.md ] && check "1" "1" "12.6c rules/code-minimalism.md exists" || check "0" "1" "12.6c rules/code-minimalism.md exists"

# ─── 12.7 — project-context-primer hooked in using-cortex ───
PCP_HITS=$(grep -c "project-context-primer" skills/using-cortex/SKILL.md 2>/dev/null || echo 0)
check_ge "$PCP_HITS" "1" "12.7  project-context-primer referenced in using-cortex/SKILL.md"

# ─── 12.4 — orchestrator references all 11 guidance files ───
GUIDANCE_FILES=(task-scoring workflow-router agent-selection skill-recommendations \
  checkpoints review-selection cost-awareness anti-rationalization \
  learning-loop calibration-rules persona-routing)
MISSING_GUIDANCE=0
for g in "${GUIDANCE_FILES[@]}"; do
  if ! grep -q "$g.md\|$g[^.]" guidance/orchestrator.md 2>/dev/null && ! grep -q "$g" guidance/orchestrator.md 2>/dev/null; then
    echo "  ⚠️  orchestrator.md may not reference guidance/$g.md (verify manually)"
  fi
  [ -f "guidance/$g.md" ] || { echo "❌ MISSING guidance/$g.md"; MISSING_GUIDANCE=$((MISSING_GUIDANCE+1)); }
done
check "$MISSING_GUIDANCE" "0" "12.4  all 11 guidance files exist"

# ─── Structural — core files present ───
CORE_OK=1
for f in core/SKILLS.md core/SCHEMA.md core/GLOSSARY.md; do
  [ -f "$f" ] || { echo "❌ MISSING $f"; CORE_OK=0; }
done
check "$CORE_OK" "1" "core/ has SKILLS.md + SCHEMA.md + GLOSSARY.md"

# ─── Structural — every skill dir has a SKILL.md ───
SKILL_DIRS=$(find skills -mindepth 1 -maxdepth 1 -type d | sort)
SKILL_NO_MD=0
for d in $SKILL_DIRS; do
  base=$(basename "$d")
  # ponytail sub-skills live as subdirs under skills/ponytail/
  if [ "$base" = "ponytail" ]; then
    [ -f "$d/SKILL.md" ] || { echo "❌ MISSING $d/SKILL.md"; SKILL_NO_MD=$((SKILL_NO_MD+1)); }
    for sub in "$d"/*/; do
      [ -f "${sub}SKILL.md" ] || { echo "❌ MISSING ${sub}SKILL.md"; SKILL_NO_MD=$((SKILL_NO_MD+1)); }
    done
  else
    [ -f "$d/SKILL.md" ] || { echo "❌ MISSING $d/SKILL.md"; SKILL_NO_MD=$((SKILL_NO_MD+1)); }
  fi
done
check "$SKILL_NO_MD" "0" "every skill dir has SKILL.md"

# ─── Structural — SKILL.md description length (SCHEMA.md ≤200 char rule) ───
DESC_VIOLATIONS=0
for f in skills/*/SKILL.md skills/*/*/SKILL.md; do
  [ -f "$f" ] || continue
  len=$(awk '
    /^description: *>/ { flag=1; next }
    flag && /^---$/ { exit }
    flag { sub(/^[ \t]+/,""); printf "%s ", $0; next }
    /^description:/ {
      v = $0
      sub(/^description:[ \t]*/, "", v)
      gsub(/^"|"$/, "", v)
      printf "%s", v
      exit
    }
  ' "$f" | LC_ALL=C.utf8 wc -m)
  if [ "$len" -gt 200 ]; then
    echo "❌ $f: description is $len chars (limit 200)"
    DESC_VIOLATIONS=$((DESC_VIOLATIONS+1))
  fi
done
check "$DESC_VIOLATIONS" "0" "all SKILL.md descriptions ≤200 chars"

# ─── Structural — personas all present ───
PERSONAS=(designer frontend-dev backend-dev devops flutter-dev react-native-dev data-scientist)
PERSONA_MISSING=0
for p in "${PERSONAS[@]}"; do
  [ -f "personas/$p.md" ] || { echo "❌ MISSING personas/$p.md"; PERSONA_MISSING=$((PERSONA_MISSING+1)); }
done
check "$PERSONA_MISSING" "0" "all 7 personas present"

# ─── Structural — rules ───
RULES=(code-hygiene code-quality safety code-minimalism)
RULES_MISSING=0
for r in "${RULES[@]}"; do
  [ -f "rules/$r.md" ] || { echo "❌ MISSING rules/$r.md"; RULES_MISSING=$((RULES_MISSING+1)); }
done
check "$RULES_MISSING" "0" "all 4 rules present"

# ─── Structural — adapters ───
ADAPTERS=(pi opencode claude-code codex)
ADAPTER_MISSING=0
for a in "${ADAPTERS[@]}"; do
  [ -f "adapters/$a/tool-mapping.md" ] || { echo "❌ MISSING adapters/$a/tool-mapping.md"; ADAPTER_MISSING=$((ADAPTER_MISSING+1)); }
  [ -f "adapters/$a/INSTALL.md" ] || { echo "❌ MISSING adapters/$a/INSTALL.md"; ADAPTER_MISSING=$((ADAPTER_MISSING+1)); }
done
check "$ADAPTER_MISSING" "0" "all 4 adapters have tool-mapping + INSTALL"

# ─── Structural — platform plugin manifests exist (closes the class of gap ───
# that let .claude-plugin/plugin.json go missing undetected; this check is
# file-presence only, not a schema/live-load check -- see adapters/*/INSTALL.md
# for what each manifest must contain).
MANIFEST_MISSING=0
[ -f ".claude-plugin/plugin.json" ] || { echo "❌ MISSING .claude-plugin/plugin.json"; MANIFEST_MISSING=$((MANIFEST_MISSING+1)); }
[ -f ".codex-plugin/plugin.json" ] || { echo "❌ MISSING .codex-plugin/plugin.json"; MANIFEST_MISSING=$((MANIFEST_MISSING+1)); }
check "$MANIFEST_MISSING" "0" "claude-code + codex plugin manifests present"

# ─── Sub-suite: adapters (12.8) ───
echo ""
if [ -x "$SCRIPT_DIR/test-adapters.sh" ]; then
  if bash "$SCRIPT_DIR/test-adapters.sh"; then
    PASS=$((PASS+1))
    [ "$QUIET" = 0 ] && echo "✅ test-adapters.sh passed"
  else
    FAIL=$((FAIL+1))
    FAILMSGS+=("test-adapters.sh")
    echo "❌ test-adapters.sh failed"
  fi
else
  echo "⚠️  test-adapters.sh not found, skipping"
fi

# ─── Sub-suite: references (12.3) ───
echo ""
if [ -x "$SCRIPT_DIR/test-references.sh" ]; then
  if bash "$SCRIPT_DIR/test-references.sh"; then
    PASS=$((PASS+1))
    [ "$QUIET" = 0 ] && echo "✅ test-references.sh passed"
  else
    FAIL=$((FAIL+1))
    FAILMSGS+=("test-references.sh")
    echo "❌ test-references.sh failed"
  fi
else
  echo "⚠️  test-references.sh not found, skipping"
fi

# ─── Sub-suite: hooks (smoke) ───
echo ""
if [ -x "$SCRIPT_DIR/test-hooks.sh" ]; then
  if bash "$SCRIPT_DIR/test-hooks.sh"; then
    PASS=$((PASS+1))
    [ "$QUIET" = 0 ] && echo "✅ test-hooks.sh passed"
  else
    FAIL=$((FAIL+1))
    FAILMSGS+=("test-hooks.sh")
    echo "❌ test-hooks.sh failed"
  fi
else
  echo "⚠️  test-hooks.sh not found, skipping"
fi

# ─── F-44: generated health.json + xref.txt (never hand-maintained) ───
echo ""
echo "─── Generating .cortex/health.json + .cortex/xref.txt (F-44) ───"
mkdir -p .cortex

BROKEN_REFS=$(bash "$SCRIPT_DIR/test-references.sh" 2>/dev/null | grep -c "❌ BROKEN")
STALE_KNOWLEDGE=$(grep -c "| *stale *|" knowledge/INDEX.md 2>/dev/null)
[ -z "$STALE_KNOWLEDGE" ] && STALE_KNOWLEDGE=0
SKILL_COUNT=$(find skills -name SKILL.md | wc -l | tr -d ' ')
AGENT_COUNT=$(find agents -maxdepth 1 -name "*.md" | wc -l | tr -d ' ')
ORPHAN_THOUGHTS=$(find thoughts/shared -maxdepth 2 -name "*.md" 2>/dev/null | while read -r f; do
  grep -q "$(basename "$f")" knowledge/INDEX.md 2>/dev/null || echo "$f"
done | wc -l | tr -d ' ')

cat > .cortex/health.json << EOF
{
  "generated_at": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "skill_count": $SKILL_COUNT,
  "agent_count": $AGENT_COUNT,
  "broken_ref_count": $BROKEN_REFS,
  "stale_knowledge_count": $STALE_KNOWLEDGE,
  "orphan_thoughts_count": $ORPHAN_THOUGHTS
}
EOF
[ "$QUIET" = 0 ] && echo "✅ wrote .cortex/health.json"

# Cross-reference index: every skills/guidance/personas/agents/rules mention
# across the repo, grep-built so it can't drift from a hand-maintained doc.
grep -rnoE '(skills|guidance|personas|agents|rules)/[A-Za-z0-9_.-]+' . \
  --include="*.md" --exclude-dir=".git" --exclude-dir="node_modules" \
  --exclude-dir=".cortex" 2>/dev/null | sort > .cortex/xref.txt
[ "$QUIET" = 0 ] && echo "✅ wrote .cortex/xref.txt ($(wc -l < .cortex/xref.txt | tr -d ' ') refs)"

# ─── Summary ───
echo ""
echo "============================================"
echo "  PASS: $PASS   FAIL: $FAIL"
if [ "$FAIL" -gt 0 ]; then
  echo "  Failed checks:"
  for m in "${FAILMSGS[@]}"; do echo "    - $m"; done
  echo "============================================"
  exit 1
fi
echo "  All checks passed."
echo "============================================"
exit 0
