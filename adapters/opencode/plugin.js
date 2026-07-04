// Cortex plugin for OpenCode.
//
// Conforms to the real OpenCode plugin API (verified against
// @opencode-ai/plugin v1.17.11 SDK + the embedded plugin docs in the opencode
// binary). Published SDK has since moved to v1.17.13 (2 patches ahead, not
// yet re-verified here -- worth another pass if plugin loading ever breaks).
// A plugin module exports `default` (or a named export) of type
// `Plugin = (input, options?) => Promise<Hooks>` — a FUNCTION, not a plain
// object, that returns a Promise resolving to a Hooks object. Hook handlers
// mutate their `output` argument in place and return void.
//
// Cortex's job here is to inject the session bootstrap (the using-cortex skill
// + the opencode tool mapping) into the system prompt at session start, and to
// keep it present after compaction. opencode's Config has NO `skills` field
// (skills are discovered from the project's `skills/` directory), so unlike the
// legacy plugin we do NOT register a `config` hook.
import { readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const BOOTSTRAP_MARKER = "<!-- CORTEX_BOOTSTRAP -->";
const BLOCK_HEADER = "# Cortex Session Bootstrap";
const _bootstrapCache = new Map();

function normalizePath(p) {
  return normalize(p).split(sep).join("/");
}

function extractAndStripFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return { frontmatter: {}, body: text };
  const frontmatter = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    const q = val[0];
    if ((q === '"' || q === "'") && val[val.length - 1] === q) val = val.slice(1, -1);
    frontmatter[key] = val;
  }
  return { frontmatter, body: m[2].replace(/^\r?\n/, "") };
}

// Resolve the cortex repo root. opencode passes `input.directory` (the project
// dir) but the plugin lives in the cortex package; we resolve relative to this
// module's location so the bootstrap is always read from the cortex install,
// not the user's project.
function resolveRoot(input) {
  const here = dirname(fileURLToPath(import.meta.url));
  return dirname(dirname(here)); // adapters/opencode/ -> adapters/ -> cortex root
}

function loadBootstrap(rootDir) {
  const key = normalizePath(rootDir);
  if (_bootstrapCache.has(key)) return _bootstrapCache.get(key);
  let skill = "";
  let mapping = "";
  try {
    skill = extractAndStripFrontmatter(
      readFileSync(join(rootDir, "skills", "using-cortex", "SKILL.md"), "utf-8"),
    ).body;
  } catch {}
  try {
    mapping = readFileSync(join(rootDir, "adapters", "opencode", "tool-mapping.md"), "utf-8");
  } catch {}
  const bundle = { skill, mapping };
  _bootstrapCache.set(key, bundle);
  return bundle;
}

// Build the bootstrap block once. The marker bookends the block so the dedup
// guard can detect an already-injected system prompt.
function buildBootstrapBlock(rootDir) {
  const { skill, mapping } = loadBootstrap(rootDir);
  if (!skill && !mapping) return "";
  return (
    `${BOOTSTRAP_MARKER}\n` +
    `${BLOCK_HEADER}\n\n` +
    `## using-cortex skill\n\n${skill}\n\n` +
    `## OpenCode tool mapping\n\n${mapping}\n\n` +
    `<!-- /CORTEX_BOOTSTRAP -->\n`
  );
}

// The opencode Plugin. Async function returning a Hooks object.
async function CortexPlugin(input) {
  const rootDir = resolveRoot(input);
  return {
    // Inject the bootstrap into the conversation by mutating
    // `output.messages` — opencode's `experimental.chat.messages.transform`
    // hook (verified called at runtime; the system.transform hook is invoked
    // but its output.system is not propagated to the model). We prepend a
    // synthetic text part carrying the bootstrap block to the FIRST user
    // message in the batch. Dedup on the block header so re-fires (every
    // agent step re-runs the transform) never stack a second block.
    "experimental.chat.messages.transform"(input, output) {
      const block = buildBootstrapBlock(rootDir);
      if (!block) return;
      const messages = Array.isArray(output.messages) ? output.messages : [];
      if (messages.length === 0) return;
      // Find the first user message (role === "user").
      const firstUser = messages.find((m) => m && m.info && m.info.role === "user");
      if (!firstUser) return;
      const parts = Array.isArray(firstUser.parts) ? firstUser.parts : [];
      // Dedup: if any existing part already carries the block header, do nothing.
      if (parts.some((p) => p && typeof p.text === "string" && p.text.includes(BLOCK_HEADER))) return;
      // Prepend a synthetic text part. opencode's TextPart requires type:"text"
      // and text; id/sessionID/messageID are optional for injected parts.
      firstUser.parts = [{ type: "text", text: block }, ...parts];
    },
  };
}

export default CortexPlugin;
// Named `server` alias for consumers using the SDK's `PluginModule.server`
// typing, and a back-compat named export for the legacy CortexPlugin name.
export const server = CortexPlugin;
export { CortexPlugin };
