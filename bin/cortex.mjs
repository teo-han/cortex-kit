#!/usr/bin/env node
// cortex.mjs — CLI entry point
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PKG = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf8"));

const VERSION = PKG.version;

const HELP = `
Cortex v${VERSION} — Smart, lightweight, memory-enabled skill system

Usage (after install, see scripts/install.sh -- the bin name is
\`cortex-kit\`, not \`cortex\`; the unscoped npm name is taken by an
unrelated package):
  cortex-kit init                    Initialize cortex in the current project
  cortex-kit setup [--platform <p>]  Auto-configure detected platforms
  cortex-kit status                  Show configuration status
  cortex-kit --version               Show version
  cortex-kit --help                  Show this help

Platforms:
  opencode, pi, codex, claude-code, antigravity, vscode, cursor

Examples (without a global install -- \`npx cortex-kit\` also resolves to
the wrong package; use the full scoped name):
  npx @teo-han/cortex-kit init                # AGENTS.md + thoughts/ scaffold
  npx @teo-han/cortex-kit setup               # Auto-detect and configure all platforms
  npx @teo-han/cortex-kit setup --platform vscode  # Configure only VS Code
  npx @teo-han/cortex-kit status              # What's configured?
`;

main();

function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    console.log(HELP);
    return;
  }

  if (args[0] === "--version" || args[0] === "-v") {
    console.log(`cortex v${VERSION}`);
    return;
  }

  const subcommand = args[0];
  const rest = args.slice(1);

  switch (subcommand) {
    case "init":
      import(join(__dirname, "init.mjs")).then((m) => m.run(rest)).catch((e) => {
        console.error(e && e.stack ? e.stack : String(e));
        process.exit(1);
      });
      break;
    case "setup":
      import(join(__dirname, "setup.mjs")).then((m) => m.run(rest)).catch((e) => {
        console.error(e && e.stack ? e.stack : String(e));
        process.exit(1);
      });
      break;
    case "status":
      import(join(__dirname, "status.mjs")).then((m) => m.run(rest)).catch((e) => {
        console.error(e && e.stack ? e.stack : String(e));
        process.exit(1);
      });
      break;
    default:
      console.error(`Unknown command: ${subcommand}`);
      console.error("Run 'cortex --help' for usage.");
      process.exit(1);
  }
}
