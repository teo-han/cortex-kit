const fs = require('fs');
const path = require('path');
const { getClaudeDir } = require('./ponytail-config.cjs');

// F-34 — env-gated hook logging. Default OFF so prod stays quiet; opt in via
// CORTEX_HOOK_DEBUG=1 to append {hook,ts,ms,...} to .cortex/hook-log.jsonl.
// .cortex/ is git-ignored so logs never leak into commits.
const HOOK_DEBUG = process.env.CORTEX_HOOK_DEBUG === '1';
function logHook(event, ms, mode, err) {
  if (!HOOK_DEBUG) return;
  try {
    const line = { hook: 'ponytail', event, ts: Date.now(), ms, mode };
    if (err) line.err = String(err);
    const dot = path.join(process.cwd(), '.cortex');
    fs.mkdirSync(dot, { recursive: true });
    fs.appendFileSync(path.join(dot, 'hook-log.jsonl'), JSON.stringify(line) + '\n');
  } catch { /* opt-in feature, never block */ }
}

const STATE_FILE = '.ponytail-active';
const isCopilot = Boolean(process.env.COPILOT_PLUGIN_DATA);
const isCodex = !isCopilot && Boolean(process.env.PLUGIN_DATA);

let stateDir = getClaudeDir();
if (isCodex) stateDir = process.env.PLUGIN_DATA;
if (isCopilot) stateDir = process.env.COPILOT_PLUGIN_DATA;

const statePath = path.join(stateDir, STATE_FILE);

function setMode(mode) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, mode);
}

function clearMode() {
  try { fs.unlinkSync(statePath); } catch (e) {}
}

// Live mode written by activate/mode-tracker. Absent flag = ponytail off.
function readMode() {
  try {
    return fs.readFileSync(statePath, 'utf8').trim() || null;
  } catch (e) {
    return null;
  }
}

function writeHookOutput(event, mode, context = '') {
  const t0 = HOOK_DEBUG ? Date.now() : 0;
  try {
    if (isCopilot) {
      // Copilot reads additionalContext on SessionStart; ignores output elsewhere.
      process.stdout.write(JSON.stringify(
        event === 'SessionStart' && context ? { additionalContext: context } : {}));
      return;
    }
    if (isCodex) {
      const output = { systemMessage: `PONYTAIL:${mode.toUpperCase()}` };
      if (context) {
        output.hookSpecificOutput = {
          hookEventName: event,
          additionalContext: context,
        };
      }
      process.stdout.write(JSON.stringify(output));
      return;
    }
    // Native Claude: SessionStart accepts raw stdout, but SubagentStart and
    // UserPromptSubmit need the hookSpecificOutput JSON form or the context
    // is dropped.
    if (event === 'SubagentStart' || event === 'UserPromptSubmit') {
      process.stdout.write(JSON.stringify(
        { hookSpecificOutput: { hookEventName: event, additionalContext: context } }));
      return;
    }
    process.stdout.write(context);
  } catch (e) {
    logHook(event, 0, mode, e);
    throw e;
  } finally {
    if (HOOK_DEBUG) logHook(event, Date.now() - t0, mode);
  }
}

module.exports = {
  clearMode,
  isCodex,
  isCopilot,
  logHook,
  readMode,
  setMode,
  writeHookOutput,
};
