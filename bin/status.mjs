// status.mjs — Configuration status report
import { existsSync, readFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { which } from "./lib/which.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CORTEX_ROOT = resolve(__dirname, "..");

export function run(args) {
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`
  cortex status — show platform configuration status

  Usage: cortex status

    --help, -h    Show this help
`);
    return;
  }
  const cwd = process.cwd();

  console.log(`\n  Cortex status\n`);
  console.log(`  Cortex root: ${CORTEX_ROOT}`);
  console.log(`  Project:     ${cwd}\n`);

  // Check version
  const pkg = JSON.parse(readFileSync(join(CORTEX_ROOT, "package.json"), "utf8"));
  console.log(`  Version:     v${pkg.version}\n`);

  // Check project files
  console.log("  Project files:");
  const agentsMd = join(cwd, "AGENTS.md");
  if (existsSync(agentsMd)) {
    console.log(`  \u2713 AGENTS.md exists`);
  } else {
    console.log(`  \u2717 AGENTS.md missing (run: cortex init)`);
  }

  const thoughtsDir = join(cwd, "thoughts");
  if (existsSync(thoughtsDir)) {
    console.log(`  \u2713 thoughts/ exists`);
  } else {
    console.log(`  \u2717 thoughts/ missing (run: cortex init)`);
  }

  const cortexDir = join(cwd, ".cortex");
  if (existsSync(cortexDir)) {
    console.log(`  \u2713 .cortex/ exists (runtime state)`);
  } else {
    console.log(`  \u2298 .cortex/ not yet created (created on first task)`);
  }

  // Check platforms
  console.log("\n  Platform configuration:");

  // opencode
  const opencodeConfig = join(homedir(), ".config", "opencode", "opencode.json");
  if (existsSync(opencodeConfig)) {
    try {
      const config = JSON.parse(readFileSync(opencodeConfig, "utf8"));
      const hasCortex = Array.isArray(config.plugin) && config.plugin.some((p) => {
        const src = typeof p === "string" ? p : Array.isArray(p) ? p[0] : null;
        return src && src.includes("cortex");
      });
      console.log(`  ${hasCortex ? "\u2713" : "\u2717"} opencode: ${hasCortex ? "configured" : "not configured (run: cortex setup)"}`);
    } catch {
      console.log(`  \u2717 opencode: config parse error`);
    }
  } else {
    console.log(`  \u2298 opencode: not detected`);
  }

  // pi
  if (which("pi")) {
    const piSettingsPath = join(homedir(), ".pi", "agent", "settings.json");
    let configured = false;
    if (existsSync(piSettingsPath)) {
      try {
        const settings = JSON.parse(readFileSync(piSettingsPath, "utf8"));
        configured = Array.isArray(settings.packages) &&
          settings.packages.some((p) => {
            const src = typeof p === "string" ? p : Array.isArray(p) ? p[0] : null;
            return src && src.includes("cortex");
          });
      } catch {}
    }
    console.log(`  ${configured ? "\u2713" : "\u2298"} pi: ${configured ? "configured" : "CLI detected (run: cortex setup to configure)"}`);
  } else {
    console.log(`  \u2298 pi: not detected`);
  }

  // codex
  if (which("codex")) {
    console.log(`  \u2713 codex: CLI detected (run: cortex setup to configure)`);
  } else {
    console.log(`  \u2298 codex: not detected`);
  }

  // claude-code
  if (which("claude")) {
    const claudeSkillsCortex = join(homedir(), ".claude", "skills", "cortex");
    const claudeOk = existsSync(claudeSkillsCortex);
    console.log(`  ${claudeOk ? "\u2713" : "\u2717"} claude-code: ${claudeOk ? "configured" : "not configured (run: cortex setup)"}`);
  } else {
    console.log(`  \u2298 claude-code: not detected`);
  }

  // antigravity
  if (which("agy")) {
    // cortex is installed as an agy plugin if `agy plugin list` shows it.
    let agyOk = false;
    try {
      const out = execSync(`agy plugin list`, { stdio: "pipe", timeout: 10000 });
      agyOk = String(out).includes("\"name\": \"cortex\"");
    } catch {}
    console.log(`  ${agyOk ? "\u2713" : "\u2717"} antigravity: ${agyOk ? "configured" : "not configured (run: cortex setup)"}`);
  } else {
    console.log(`  \u2298 antigravity: not detected`);
  }

  // vscode
  if (existsSync(join(cwd, ".vscode")) || which("code")) {
    const agentsOk = existsSync(agentsMd);
    console.log(`  ${agentsOk ? "\u2713" : "\u2717"} vscode: ${agentsOk ? "AGENTS.md ready" : "AGENTS.md missing"}`);
  } else {
    console.log(`  \u2298 vscode: not detected`);
  }

  // H-03 — Cursor needs no adapter and no setup step: it reads AGENTS.md
  // natively (repo root, already shipped) and can load Claude's
  // .claude-plugin/marketplace.json skills/plugins directly. Report this so
  // users don't wonder whether Cursor is unsupported.
  if (existsSync(join(cwd, ".cursor")) || which("cursor")) {
    console.log(`  ✓ cursor: covered — reads AGENTS.md natively, no setup needed`);
  }

  console.log("");
}

function which_unused() { /* which is now imported from ./lib/which.mjs */ }

