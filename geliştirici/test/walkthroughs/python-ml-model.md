# Walkthrough: Python ML Training Script

A manual functional walkthrough for a Data Science task. Simulates adding
an ML model training script to a Python project, exercising the
`data-scientist` persona and the Standard/High Assurance path.

## Task

> "Add a training script for a churn-prediction model. Use the customer
> data in `data/customers.csv`, train a gradient-boosted classifier, log
> metrics to MLflow, and save the model artifact."

## Precondition

A Python project with `requirements.txt` (pandas, scikit-learn installed),
`data/customers.csv` present, no ML code yet. MLflow server available.

## Step 1 — Session Bootstrap + Context Prime

`AGENTS.md` → orchestrator. `project-context-primer` loads README, scans
structure (sees `data/`, `requirements.txt` with pandas/sklearn, no `src/`
yet), reads `rules/`.

## Step 2 — Orchestrator Scores

| Metric | Score | Reasoning |
|--------|-------|-----------|
| Complexity | ~50 | training script + feature engineering + MLflow logging + model save; single primary file + helpers |
| Risk | ~55 | **data leakage risk** if feature engineering uses target; **reproducibility risk** if seed unset; silent-failure risk if metrics logged wrong |
| Scope | ~45 | `src/train.py`, `src/features.py`, `requirements.txt` (mlflow add), `models/` dir |
| Novelty | ~40 | standard ML pattern, but new to this codebase |
| Reversibility | ~60 | script-only; reversible by deletion, but a bad model deployed is hard to undo |

Composite ~50, Risk 55 → **High Assurance** (Composite 55-75 OR Risk 60-70
boundary; Risk 55 is close — orchestrator may escalate to High Assurance
given the data-leakage and reproducibility risks).

**Verify:** the agent flags data leakage and reproducibility as the risk
drivers, not just "it's ML."

## Step 3 — Workflow + Personas

- **Workflow:** High Assurance →
  `research → plan → implement → review → TDD → verify`
- **Agent count:** Complexity 50 → 2 agents
- **Recommended personas:** `guidance/persona-routing.md` — `*.py` +
  `requirements.txt` with pandas/sklearn + "model"/"training" keywords →
  **`data-scientist` (Selin)**.

The `data-scientist` persona is active throughout. Selin's "Asla Yapma"
list governs:

- Random seed set before training (or reproducibility fails)
- No target leakage in feature engineering
- Temporal split for time-series data (if `customers.csv` has a time
  column) — not random split
- MLflow tracking on every run
- Notebook → module: production logic in `src/`, not a notebook

## Step 4 — Research

`codebase-locator` finds `data/customers.csv`, any existing `src/` code
(none), `requirements.txt`. `codebase-analyzer` profiles the CSV columns —
which are features, which is the target (`churn`), are there timestamps
(temporal split candidate).

**Verify:** research identifies the target column and flags any timestamp
column for temporal-split consideration.

## Step 5 — Plan + Architecture Review

`skills/plan/SKILL.md` — phased plan:

1. Feature engineering module (`src/features.py`) — leakage-safe
2. Training script (`src/train.py`) — seed, split, train, log, save
3. MLflow integration — `mlflow.autolog()` or explicit `log_metric`/
   `log_param`/`log_artifact`
4. Tests — inference test + data schema test

After plan self-review, **After Design checkpoint** runs
`skills/architecture-review/SKILL.md` (High Assurance+). The 8-category
checklist flags:

- **Data & State:** is the train/test split leakage-safe?
- **Failure Modes:** what if `customers.csv` is missing columns? what if
  MLflow server is down?
- **Operability:** can the training be re-run with `dvc repro` later?

**Verify:** architecture review explicitly checks data leakage in the
Data & State category.

## Step 6 — Implementation + Minimalism

`skills/implement/SKILL.md` runs `rules/code-minimalism.md` before each
code-writing step:

- YAGNI: is hyperparameter tuning needed? No — baseline model first
  (Selin's methodology: "önce baseline model"). Defer `Optuna`/`GridSearch`
  to a later iteration.
- Stdlib: `sklearn` already installed — use
  `GradientBoostingClassifier`, no new deep-learning framework.
- Native: `mlflow.autolog()` covers most logging — do not hand-write
  `log_metric` for every metric unless autolog misses something.
- One-liner: not applicable.
- Minimum code: the smallest `train.py` that loads data, splits
  (leakage-safe), trains, logs to MLflow, saves model.

Selin's "Lazy code without its check is unfinished" — non-trivial logic
(the feature engineering, the split) leaves ONE runnable check: an
`assert`-based `__main__` self-check or a small `test_*.py` verifying the
split is leakage-safe (target not in features).

**Verify:** the implementer did not add `Optuna` or a hyperparameter
sweep — that is YAGNI for a baseline. The minimalism ladder rung is cited.

## Step 7 — TDD (Recommended, Risk 31-70)

Risk 55 → TDD recommended (not mandatory, but tests unless explicit reason).
Selin's standards require: `pytest` + `pandera` for data schema, inference
test (`assert model.predict(X) shape`).

- "training script loads customers.csv without error"
- "feature engineering excludes the target column" (leakage test)
- "model.predict returns expected shape"
- "MLflow run is created with expected params"

**Verify:** the leakage test exists — `assert 'churn' not in
feature_columns`. This is the single most important ML test.

## Step 8 — Review

`code-review/SKILL.md` REVIEWING mode, Step 2 concrete checks:

- `git grep -i "password\|secret\|api_key\|token"` — MLflow tracking URI
  or DB connection string hardcoded? (🔴 if credentials in code)
- Debug log scan — no stray `print()` (use `logging` or MLflow)
- `pytest` passes
- Reproducibility: `np.random.seed` / `random.seed` set at script top?
  (🟡 important if missing)

**Verify:** the reviewer flags missing seed as 🟡 important (not 🔴, since
it is a baseline, but reproducibility is a stated risk).

## Step 9 — Verification + Knowledge

`verification-before-completion`: show `pytest` output, `mlflow ui` run
confirming the run appears, model artifact saved to `models/`.

`knowledge-base-update`:

- **decision:** temporal split used (or not, with reason) — record to
  `knowledge/`
- **gotcha:** MLflow `autolog` does not log `feature_names` — record the
  workaround
- **convention:** seed set at script top, `np.random.seed(42)` — record as
  project convention

**Verify:** `knowledge/INDEX.md` has new rows. The MLflow autolog gotcha
is recorded so the next person does not rediscover it.

## Expected Failures (framework violations to watch for)

- Agent does random split on time-series data → `data-scientist` persona
  "Asla Yapma" violation.
- Agent adds `Optuna` hyperparameter sweep for a baseline →
  `code-minimalism.md` YAGNI violation.
- No leakage test (target not excluded from features) → TDD gap + Selin's
  standards violation.
- No random seed → reproducibility risk not mitigated (the risk the
  orchestrator flagged in Step 2).
- Agent trains in a notebook and commits the notebook with outputs →
  Selin's "notebook → module" + `code-hygiene.md` violation.
