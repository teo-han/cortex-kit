# Calibration Rules — Threshold Adjustment from Learning

## Purpose

The learning loop records task outcomes. Over time, patterns in those records
reveal that the orchestrator's thresholds need adjustment. This document defines
when and how to calibrate.

## Calibration Triggers

### Trigger 1: Pattern Repetition

**Condition**: The same problem type (identified by Pattern field) appears 3+
times in the learning loop.

**Action**: Increase the Risk threshold for that problem type by +10.

**Example**: "DB migration failed 3 times due to missing rollback" → all DB
migration tasks get Risk +10, pushing more of them into High Assurance.

### Trigger 2: Fast Path Failures

**Condition**: 5 consecutive Fast Path tasks report issues (Worked: no).

**Action**: Lower the Fast Path Composite threshold from 25 to 20 (more
selective — fewer tasks qualify for Fast Path).

### Trigger 3: Over-Engineering

**Condition**: 5 consecutive High Assurance tasks report "no issues" in review
(Worked: yes, Issue: none).

**Action**: Raise the High Assurance threshold from 55 to 60 (fewer tasks enter
High Assurance, reducing unnecessary ceremony).

### Trigger 4: Capacity Threshold

**Condition**: The learning loop exceeds 50 records.

**Action**: Run pattern extraction:
1. Read all Pattern fields from records
2. Group similar patterns together
3. Synthesize each group into a single lesson
4. Write the synthesized lessons to the "Extracted Patterns" section of
   `learning-loop.md`
5. Archive old records (move to a date-stamped archive section)

## How to Apply Calibration

Calibration is **not automatic**. The agent reviews the learning loop, checks
trigger conditions, and proposes threshold changes to the user. The user
confirms before changes take effect.

This keeps a human in the loop for systemic changes while allowing the system
to learn from experience.

## Calibration Record Format

When a calibration is applied, record it:

```
## Calibration [date]
Trigger  : [which trigger fired]
Change   : [what threshold was adjusted, old → new]
Evidence : [which learning-loop records triggered this]
```

## Threshold Reference (Default Values)

| Threshold | Default | Adjustable? |
|---|---|---|
| Fast Path Composite | < 25 | Yes (Trigger 2) |
| Standard Path Composite | 25-55 | No |
| High Assurance Composite | 55-75 | Yes (Trigger 3) |
| Critical Path Composite | > 75 | No |
| Risk override for Critical | >= 70 | No (hard rule) |
| Risk override for High Assurance | >= 60 | No |
| Pattern repetition threshold | 3+ | No |
| Fast Path failure threshold | 5 consecutive | No |
| Over-engineering threshold | 5 consecutive | No |
| Pattern extraction threshold | 50+ records | No |