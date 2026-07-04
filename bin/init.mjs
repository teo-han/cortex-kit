// init.mjs — Project initialization (AGENTS.md + thoughts/ scaffold)
import { existsSync, mkdirSync, writeFileSync, readFileSync, symlinkSync, copyFileSync, rmSync, appendFileSync, readdirSync, lstatSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CORTEX_ROOT = resolve(__dirname, "..");

// Decide whether to symlink or copy AGENTS.md into the project. A symlink is
// fragile when CORTEX_ROOT points into a temporary package cache (npx, npm
// ci cache) — an `npm cache clean` or version bump leaves a DANGLING symlink
// that silently breaks every adapter's bootstrap (all read AGENTS.md). When
// CORTEX_ROOT is under a known cache dir, copy instead; otherwise symlink
// (stable global installs) with a copy fallback when symlinking throws.
function shouldCopyInsteadOfSymlink() {
  const root = CORTEX_ROOT;
  const cacheMarkers = ["/_npx/", "/.npm/_npx/", "/.cache/", "/node_modules/.cache/"];
  return cacheMarkers.some((m) => root.includes(m));
}

export function run(args) {
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`
  cortex init — scaffold AGENTS.md + thoughts/ in this project

  Usage: cortex init [--force|-f]

    --force, -f   Overwrite existing scaffold files
    --help, -h    Show this help
`);
    return;
  }
  const force = args.includes("--force") || args.includes("-f");
  const cwd = process.cwd();
  const projectName = cwd.split("/").pop() || "project";

  console.log(`\n  Cortex init — ${projectName}\n`);

  let steps = 0;
  let skipped = 0;

  // Step 1: Create AGENTS.md (symlink to cortex AGENTS.md when the cortex root
  // is a stable install; copy when under a temporary npx/cache dir to avoid
  // dangling symlinks after cache cleanup).
  const agentsPath = join(cwd, "AGENTS.md");
  const cortexAgents = join(CORTEX_ROOT, "AGENTS.md");

  if (existsSync(agentsPath) && !force) {
    console.log("  \u2298 AGENTS.md already exists (use --force to overwrite)");
    skipped++;
  } else if (shouldCopyInsteadOfSymlink()) {
    try {
      if (existsSync(agentsPath)) rmSync(agentsPath);
      copyFileSync(cortexAgents, agentsPath);
      console.log(`  \u2713 AGENTS.md copied (cortex root under cache: ${CORTEX_ROOT})`);
      steps++;
    } catch (e) {
      console.error(`  \u2717 AGENTS.md failed: ${e.message}`);
    }
  } else {
    try {
      if (existsSync(agentsPath)) {
        rmSync(agentsPath);
      }
      symlinkSync(cortexAgents, agentsPath);
      console.log(`  \u2713 AGENTS.md symlinked \u2192 ${CORTEX_ROOT}`);
      steps++;
    } catch {
      // Symlink failed (Windows without admin), copy instead
      try {
        copyFileSync(cortexAgents, agentsPath);
        console.log(`  \u2713 AGENTS.md copied (symlink not available)`);
        steps++;
      } catch (e) {
        console.error(`  \u2717 AGENTS.md failed: ${e.message}`);
      }
    }
  }

  // Step 2: Scaffold thoughts/ directory
  const thoughtsDir = join(cwd, "thoughts");
  if (existsSync(thoughtsDir) && !force) {
    console.log("  \u2298 thoughts/ already exists (use --force to overwrite)");
    skipped++;
  } else {
    const categories = ["questions", "research", "solutions", "designs", "plans", "reviews", "handoffs"];
    const subdirs = ["shared", "me", "global"];

    for (const sub of subdirs) {
      mkdirSync(join(thoughtsDir, sub), { recursive: true });
      if (sub === "shared") {
        for (const cat of categories) {
          mkdirSync(join(thoughtsDir, sub, cat), { recursive: true });
        }
      }
      writeFileSync(join(thoughtsDir, sub, ".gitkeep"), "");
    }

    // Copy thoughts README
    const thoughtsReadme = join(CORTEX_ROOT, "thoughts", "README.md");
    if (existsSync(thoughtsReadme)) {
      copyFileSync(thoughtsReadme, join(thoughtsDir, "README.md"));
    }

    console.log(`  \u2713 thoughts/ scaffolded (${subdirs.length} dirs, ${categories.length} categories)`);
    steps++;
  }

  // Step 3: Add .cortex/ to .gitignore
  const gitignorePath = join(cwd, ".gitignore");
  const cortexIgnore = ".cortex/";
  let gitignoreNeedsUpdate = true;

  if (existsSync(gitignorePath)) {
    const content = readFileSync(gitignorePath, "utf8");
    if (content.includes(cortexIgnore)) {
      gitignoreNeedsUpdate = false;
    }
  }

  // F-02 — match the committed .gitignore exactly (incl. .opencode/skills/).
  // Generated-by-init must equal committed so fresh-clone + init don't diverge.
  if (gitignoreNeedsUpdate) {
    const entry = `\n# Cortex runtime state\n${cortexIgnore}thoughts/me/\nthoughts/global/\n.opencode/skills/\n`;
    appendFileSync(gitignorePath, entry);
    console.log(`  \u2713 .gitignore updated (.cortex/, thoughts/me/, thoughts/global/)`);
    steps++;
  } else {
    console.log("  \u2298 .gitignore already has cortex entries");
    skipped++;
  }

  // Step 4: Wire opencode skill discovery. opencode discovers skills from the
  // project's `.opencode/skills/<name>/SKILL.md` directory tree (verified
  // against opencode 1.17.11 + opencode.ai/docs/skills). The plugin's config
  // hook cannot register skills (opencode Config has no skills field), so we
  // symlink each cortex skill dir under `.opencode/skills/` here. This makes
  // all cortex skills appear in opencode's `skill` tool.
  const opencodeSkillsDir = join(cwd, ".opencode", "skills");
  const cortexSkillsDir = join(CORTEX_ROOT, "skills");
  let wired = 0;
  if (existsSync(cortexSkillsDir)) {
    mkdirSync(opencodeSkillsDir, { recursive: true });
    let skillDirs = [];
    try {
      skillDirs = readdirSync(cortexSkillsDir).filter((n) =>
        lstatSync(join(cortexSkillsDir, n)).isDirectory(),
      );
    } catch {}
    for (const name of skillDirs) {
      const link = join(opencodeSkillsDir, name);
      const target = join(cortexSkillsDir, name);
      try {
        if (existsSync(link) || (lstatSync(link, { throwIfNoEntry: false }) !== undefined)) {
          if (force) rmSync(link, { recursive: true, force: true });
          else continue; // already wired
        }
        symlinkSync(target, link);
        wired++;
      } catch {
        // Symlink unavailable (Windows without admin) — skip; user can copy.
      }
    }
    console.log(`  \u2713 .opencode/skills/ wired (${wired} skills${wired === 0 ? " already present" : ""})`);
    steps++;
  } else {
    console.log("  \u2298 .opencode/skills/ not wired (cortex skills/ not found)");
    skipped++;
  }

  // Summary
  console.log("");
  console.log(`  Done: ${steps} configured, ${skipped} skipped`);
  console.log("");
  console.log("  Next steps:");
  console.log("    cortex setup    \u2014 configure your AI platform(s)");
  console.log("");
}
