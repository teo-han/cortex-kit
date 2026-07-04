#!/usr/bin/env node
// ponytail — UserPromptSubmit mode-tracker hook
//
// Detects `/ponytail <mode>` and the "stop ponytail" / "normal mode"
// deactivation phrase in the submitted prompt, persists the switch (see
// ponytail-runtime.cjs's setMode — referenced there as "activate/mode-tracker"),
// and injects the new ruleset immediately: UserPromptSubmit fires before the
// model sees the prompt, so the switch takes effect this turn, not the next.
// Mirrors .opencode/plugins/ponytail.mjs's `command.execute.before` handler.

const fs = require('fs');
const { getDefaultMode, normalizePersistedMode, isDeactivationCommand } = require('./ponytail-config.cjs');
const { getPonytailInstructions } = require('./ponytail-instructions.cjs');
const { clearMode, setMode, writeHookOutput } = require('./ponytail-runtime.cjs');

function readPrompt() {
  let raw;
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch (e) {
    return '';
  }
  try {
    const json = JSON.parse(raw);
    return String(json.prompt || json.message || json.text || json.content || '');
  } catch (e) {
    return '';
  }
}

const prompt = readPrompt();
if (!prompt) process.exit(0);

// Whole-message match only, same as opencode's command interception — a
// mid-sentence "/ponytail" mention (e.g. "check the /ponytail folder") must
// not trigger a mode switch.
const slashMatch = prompt.trim().match(/^\/ponytail(?:\s+(\S+))?\s*$/i);

let newMode = null;
if (slashMatch) {
  newMode = normalizePersistedMode(slashMatch[1] || '') || getDefaultMode();
} else if (isDeactivationCommand(prompt)) {
  newMode = 'off';
}

if (!newMode) process.exit(0);

try {
  if (newMode === 'off') {
    clearMode();
    writeHookOutput('UserPromptSubmit', 'off', '');
  } else {
    setMode(newMode);
    writeHookOutput('UserPromptSubmit', newMode, getPonytailInstructions(newMode));
  }
} catch (e) {
  // Silent fail — a stdout/state error here must not block the user's prompt.
}
