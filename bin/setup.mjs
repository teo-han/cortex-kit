// setup.mjs — Platform detection + auto-configuration
import { existsSync, readFileSync, writeFileSync, mkdirSync, appendFileSync, symlinkSync, copyFileSync, rmSync } from "node:fs";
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
  cortex setup — configure your AI platform(s)

  Usage: cortex setup [--force|-f] [--platform <name>]

    --force, -f          Overwrite existing platform configuration
    --platform <name>    Only configure the named platform
    --help, -h            Show this help
`);
    return;
  }
  const force = args.includes("--force") || args.includes("-f");
  const platformArg = parseFlag(args, "--platform");
  const cwd = process.cwd();

  console.log(`\n  Cortex setup — detecting platforms...\n`);

  const platforms = detectPlatforms(cwd);

  if (platforms.length === 0) {
    console.log("  No AI platforms detected.");
    console.log("  Make sure your CLI tool (codex, claude, pi, etc.) is in PATH.");
    console.log("");
    return;
  }

  console.log(`  Detected: ${platforms.map((p) => p.name).join(", ")}\n`);

  let configured = 0;
  let skipped = 0;
  let failed = 0;

  for (const platform of platforms) {
    // If --platform specified, skip others
    if (platformArg && platform.name !== platformArg) {
      continue;
    }

    try {
      const result = configurePlatform(platform, cwd, force);
      if (result === "configured") {
        console.log(`  \u2713 ${platform.name}: ${platform.configured ? platform.message : "configured"}`);
        configured++;
      } else if (result === "skipped") {
        console.log(`  \u2298 ${platform.name}: already configured (use --force)`);
        skipped++;
      } else if (result === "manual") {
        console.log(`  \u26a0 ${platform.name}: ${platform.manualMessage || "manual step needed"}`);
        skipped++;
      }
    } catch (e) {
      console.error(`  \u2717 ${platform.name}: ${e.message}`);
      failed++;
    }
  }

  console.log("");
  console.log(`  Done: ${configured} configured, ${skipped} skipped, ${failed} failed`);
  console.log("");
}

// ─── Platform Detection ───────────────────────────────────────────

function detectPlatforms(cwd) {
  const platforms = [];

  // opencode — check config dir
  const opencodeConfigDir = join(homedir(), ".config", "opencode");
  if (existsSync(opencodeConfigDir) || which("opencode")) {
    platforms.push({ name: "opencode", type: "config", configPath: join(opencodeConfigDir, "opencode.json") });
  }

  // pi — check package.json pi field or pi in PATH
  const pkgPath = join(cwd, "package.json");
  let hasPiField = false;
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
      hasPiField = !!pkg.pi;
    } catch {}
  }
  if (hasPiField || which("pi")) {
    platforms.push({ name: "pi", type: "command", cmd: "pi" });
  }

  // codex
  if (which("codex")) {
    platforms.push({ name: "codex", type: "command", cmd: "codex" });
  }

  // claude-code
  if (which("claude")) {
    platforms.push({ name: "claude-code", type: "command", cmd: "claude" });
  }

  // antigravity
  if (which("agy")) {
    platforms.push({ name: "antigravity", type: "command", cmd: "agy" });
  }

  // vscode — check .vscode dir or code in PATH
  if (existsSync(join(cwd, ".vscode")) || which("code")) {
    platforms.push({ name: "vscode", type: "agents-file" });
  }

  // H-03 — Cursor deliberately has no configure step: it reads AGENTS.md
  // natively as of 2026 and needs nothing written to `.cursor/`. See
  // adapters/README.md § Cursor for the two mechanisms that already cover it.

  return platforms;
}

// ─── Platform Configuration ───────────────────────────────────────

function configurePlatform(platform, cwd, force) {
  switch (platform.name) {
    case "opencode":
      return configureOpencode(platform, cwd, force);
    case "pi":
      return configurePi(platform, cwd, force);
    case "codex":
      return configureCodex(platform, cwd, force);
    case "claude-code":
      return configureClaudeCode(platform, cwd, force);
    case "antigravity":
      return configureAntigravity(platform, cwd, force);
    case "vscode":
      return configureVscode(platform, cwd, force);
    // H-03 — "cursor" case intentionally absent: no configure step needed
    // (see comment in detectPlatforms).
    default:
      throw new Error(`Unknown platform: ${platform.name}`);
  }
}

function configureOpencode(platform, cwd, force) {
  const configPath = platform.configPath;
  const configDir = dirname(configPath);

  // Ensure config dir exists
  mkdirSync(configDir, { recursive: true });

  let config = {};
  if (existsSync(configPath)) {
    try {
      config = JSON.parse(readFileSync(configPath, "utf8"));
    } catch {
      config = {};
    }
  }

  // opencode Config field is `plugin` (singular), entries are strings or
  // [string, options] tuples (NOT `plugins` plural / `{source}` objects — the
  // legacy format was silently ignored). We register a `file://` URL pointing
  // at the plugin JS file; bare directory paths are NOT accepted by opencode.
  if (!Array.isArray(config.plugin)) config.plugin = [];
  const pluginUrl = `file://${join(CORTEX_ROOT, "adapters", "opencode", "plugin.js")}`;

  // Check if cortex is already registered (by URL or path substring)
  const existing = config.plugin.find((p) => {
    const src = typeof p === "string" ? p : Array.isArray(p) ? p[0] : null;
    return src && (src === pluginUrl || src.includes("cortex"));
  });

  if (existing && !force) {
    return "skipped";
  }

  // Remove old cortex entries if force (also remove legacy `plugins` field)
  if (force) {
    config.plugin = config.plugin.filter((p) => {
      const src = typeof p === "string" ? p : Array.isArray(p) ? p[0] : null;
      return !(src && (src === pluginUrl || src.includes("cortex")));
    });
    delete config.plugins; // legacy plural field — remove if present
  }

  config.plugin.push(pluginUrl);
  writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
  return "configured";
}

function configurePi(platform, cwd, force) {
  // Run: pi install <cortex-root>
  try {
    execSync(`pi install "${CORTEX_ROOT}"`, { cwd, stdio: "pipe", timeout: 30000 });
    return "configured";
  } catch (e) {
    // If pi install fails, suggest manual siblings
    throw new Error(
      `pi install failed. Try manually:\n` +
        `  pi install ${CORTEX_ROOT}\n` +
        `  pi install npm:@tintinweb/pi-subagents`
    );
  }
}

function configureCodex(platform, cwd, force) {
  // codex installs plugins from MARKETPLACES, not local paths directly
  // (verified via developers.openai.com/codex/plugins/build):
  //   codex plugin marketplace add <local-root>   (root has .agents/plugins/marketplace.json)
  //   codex plugin add <plugin>@<marketplace>
  // The cortex root ships `.agents/plugins/marketplace.json` (pointing at
  // itself as a local plugin) + `.codex-plugin/plugin.json`. Both steps are
  // idempotent enough; failures bubble up with a manual hint.
  try {
    execSync(`codex plugin marketplace add "${CORTEX_ROOT}"`, { cwd, stdio: "pipe", timeout: 30000 });
  } catch (e) {
    // marketplace add may fail if already registered; try the plugin add anyway
  }
  try {
    execSync(`codex plugin add cortex@cortex`, { cwd, stdio: "pipe", timeout: 30000 });
    return "configured";
  } catch (e) {
    throw new Error(
      `codex plugin add failed. Try manually:\n` +
        `  codex plugin marketplace add ${CORTEX_ROOT}\n` +
        `  codex plugin add cortex@cortex`
    );
  }
}

function configureClaudeCode(platform, cwd, force) {
  // Claude Code's real plugin model (verified via `claude plugin init` +
  // code.claude.com/docs/en/plugins): plugins auto-load from
  // `~/.claude/skills/<name>/` (with a `.claude-plugin/plugin.json` manifest
  // at the plugin root) OR per-session via `--plugin-dir <path>`. There is
  // no `claude plugin add <path>`; `claude plugin install` takes a
  // marketplace selector. We persist cortex by symlinking the cortex root
  // (which ships `.claude-plugin/plugin.json` + `hooks/hooks.json`) into
  // `~/.claude/skills/cortex/` so it auto-loads as `cortex@skills-dir`.
  const skillsDir = join(homedir(), ".claude", "skills");
  const target = join(skillsDir, "cortex");
  mkdirSync(skillsDir, { recursive: true });
  if (existsSync(target) && !force) return "skipped";
  if (existsSync(target) && force) rmSync(target, { recursive: true, force: true });
  try {
    symlinkSync(CORTEX_ROOT, target);
    return "configured";
  } catch {
    // Symlink not available (Windows without admin): instruct --plugin-dir.
    throw new Error(
      `Cannot symlink cortex into ${target}. Use the per-session flag instead:\n` +
        `  claude --plugin-dir ${CORTEX_ROOT}`
    );
  }
}

function configureAntigravity(platform, cwd, force) {
  // Antigravity CLI (agy) has a real plugin system (verified via
  // antigravity.google/docs/cli-plugins + runtime): a root `plugin.json`
  // (strict schema: name + description only) at the plugin root, with
  // skills/agents/hooks auto-discovered. `agy plugin install <dir>` stages
  // the plugin into ~/.gemini/antigravity-cli/plugins/<name>/. The cortex
  // root ships `plugin.json` + skills/ + agents/, so we install the cortex
  // root directly. ( force re-installs by uninstall + install. )
  if (!force) {
    // Check if already installed by listing.
    try {
      const out = execSync(`agy plugin list`, { cwd, stdio: "pipe", timeout: 10000 });
      if (String(out).includes("\"name\": \"cortex-kit\"")) return "skipped";
    } catch {}
  } else {
    try { execSync(`agy plugin uninstall cortex`, { cwd, stdio: "pipe", timeout: 15000 }); } catch {}
  }
  try {
    execSync(`agy plugin install "${CORTEX_ROOT}"`, { cwd, stdio: "pipe", timeout: 30000 });
    return "configured";
  } catch (e) {
    throw new Error(
      `agy plugin install failed. Try manually:\n` +
        `  agy plugin install ${CORTEX_ROOT}`
    );
  }
}

function configureVscode(platform, cwd, force) {
  // VS Code Copilot reads AGENTS.md from project root
  const target = join(cwd, "AGENTS.md");
  const source = join(CORTEX_ROOT, "AGENTS.md");

  if (existsSync(target) && !force) {
    return "skipped";
  }

  if (existsSync(target) && force) {
    rmSync(target);
  }

  try {
    symlinkSync(source, target);
    return "configured";
  } catch {
    try {
      copyFileSync(source, target);
      return "configured";
    } catch (e) {
      throw new Error(`Cannot create AGENTS.md: ${e.message}`);
    }
  }
}

function parseFlag(args, flag) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return null;
}

// H-03 — no configureCursor: Cursor needs nothing written, it reads AGENTS.md
// natively. Exported for unit tests (tests/adapters/test-setup-config.mjs).
// Not part of the CLI surface.
export {
  configureOpencode,
  configureCodex,
  configureClaudeCode,
  configureAntigravity,
  detectPlatforms,
};
