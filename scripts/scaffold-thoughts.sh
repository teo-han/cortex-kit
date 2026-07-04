#!/usr/bin/env bash
# scaffold-thoughts.sh — Create the thoughts/ directory structure in a project
# Usage: ./scripts/scaffold-thoughts.sh [--project-dir /path/to/project]
#
# Cortex-Kit uses a single `shared/` namespace (no `me/` or `global/` subdirs).
# Team-wide artifacts only — personal notes belong in your editor, not in the
# committed artifact chain.
set -euo pipefail

PROJECT_DIR="."
while [ $# -gt 0 ]; do
  case "$1" in
    --project-dir) PROJECT_DIR="$2"; shift 2 ;;
    --help)
      echo "Usage: $0 [--project-dir /path/to/project]"
      echo "Creates the thoughts/shared/ directory structure (cortex-kit layout)."
      exit 0
      ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done

# Cortex-Kit artifact categories under shared/:
#   questions, research, solutions, designs, plans, reviews, handoffs (Cortex core)
#   audits, incidents (Vibe skill outputs — committed, not git-ignored)
CATEGORIES="questions research solutions designs plans reviews handoffs audits incidents"

DIR="$PROJECT_DIR/thoughts/shared"
mkdir -p "$DIR"
for cat in $CATEGORIES; do
  mkdir -p "$DIR/$cat"
  touch "$DIR/$cat/.gitkeep"
done
# Top-level thoughts/ gitkeep + templates dir hint
touch "$DIR/.gitkeep"
mkdir -p "$PROJECT_DIR/thoughts/templates"

echo "Thoughts directory structure created at: $PROJECT_DIR/thoughts/"
echo ""
echo "Structure:"
find "$PROJECT_DIR/thoughts" -type d | sort | sed 's|^|  |'
echo ""
echo "Templates live in thoughts/templates/ (committed with the repo)."
echo "Artifacts live in thoughts/shared/<category>/ (committed, team-wide)."
