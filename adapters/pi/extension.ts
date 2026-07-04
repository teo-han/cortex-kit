import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { isToolCallEventType, type ExtensionAPI } from "@mariozechner/pi-coding-agent";

const FLAG_DEBUG = "cortex-debug";
const MSG_TYPE_BOOTSTRAP = "cortex-bootstrap";
const MSG_TYPE_GUIDANCE = "cortex-guidance";
const MSG_TYPE_GIT = "cortex-git-context";
const BOOTSTRAP_MARKER = "<!-- CORTEX_BOOTSTRAP -->";

const here = dirname(fileURLToPath(import.meta.url));
const CORTEX_ROOT = dirname(dirname(here));

let bootstrapCache: { skill: string; mapping: string } | undefined;
const injectedGuidance = new Set<string>();
let bootstrapInjected = false;
let gitCache: { branch: string; commit: string } | null | undefined;

export function clearInjectionState(): void {
  injectedGuidance.clear();
  bootstrapInjected = false;
}

function stripFrontmatter(text: string): string {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  return m ? m[2].replace(/^\r?\n/, "") : text;
}

export function getBootstrapContent(): { skill: string; mapping: string } {
  if (bootstrapCache) return bootstrapCache;
  let skill = "";
  let mapping = "";
  try {
    skill = stripFrontmatter(readFileSync(join(CORTEX_ROOT, "skills", "using-cortex", "SKILL.md"), "utf-8"));
  } catch {}
  try {
    mapping = readFileSync(join(CORTEX_ROOT, "adapters", "pi", "tool-mapping.md"), "utf-8");
  } catch {}
  bootstrapCache = { skill, mapping };
  return bootstrapCache;
}

export function piToolMapping(): string {
  return getBootstrapContent().mapping;
}

export function messageContainsBootstrap(content: string): boolean {
  return content.includes(BOOTSTRAP_MARKER);
}

function injectBootstrap(pi: ExtensionAPI): void {
  if (bootstrapInjected) return;
  const { skill, mapping } = getBootstrapContent();
  if (!skill && !mapping) return;
  bootstrapInjected = true;
  const content =
    `${BOOTSTRAP_MARKER}\n# Cortex Session Bootstrap\n\n` +
    `## using-cortex skill\n\n${skill}\n\n` +
    `## Pi tool mapping\n\n${mapping}\n`;
  pi.sendMessage({ customType: MSG_TYPE_BOOTSTRAP, content, display: !!pi.getFlag(FLAG_DEBUG) });
}

type GuidanceKind = "agents" | "claude" | "architecture";
interface GuidanceFile {
  relativePath: string;
  absolutePath: string;
  content: string;
  kind: GuidanceKind;
}

function resolveGuidance(filePath: string, projectDir: string): GuidanceFile[] {
  const fileDir = dirname(filePath);
  const rel = relative(projectDir, fileDir);
  if (rel.startsWith("..") || isAbsolute(rel)) return [];
  const parts = rel ? rel.split(sep) : [];
  const out: GuidanceFile[] = [];
  for (let depth = 0; depth <= parts.length; depth++) {
    const sub = parts.slice(0, depth).join(sep);
    const candidates: Array<{ relative: string; kind: GuidanceKind }> = [];
    if (depth > 0) {
      candidates.push({ relative: join(sub, "AGENTS.md"), kind: "agents" });
      candidates.push({ relative: join(sub, "CLAUDE.md"), kind: "claude" });
    }
    candidates.push({
      relative: sub ? join(".cortex", "guidance", sub, "architecture.md") : join(".cortex", "guidance", "architecture.md"),
      kind: "architecture",
    });
    for (const c of candidates) {
      const abs = join(projectDir, c.relative);
      if (existsSync(abs)) {
        out.push({ relativePath: c.relative.split(sep).join("/"), absolutePath: abs, content: readFileSync(abs, "utf-8"), kind: c.kind });
        break;
      }
    }
  }
  return out;
}

function handleToolCallGuidance(event: { toolName: string; input: Record<string, unknown> }, ctx: { cwd: string }, pi: ExtensionAPI): void {
  if (!["read", "edit", "write"].includes(event.toolName)) return;
  const fp = (event.input as any).file_path ?? (event.input as any).path;
  if (!fp) return;
  const fresh = resolveGuidance(fp, ctx.cwd).filter((g) => !injectedGuidance.has(g.relativePath));
  if (fresh.length === 0) return;
  for (const g of fresh) injectedGuidance.add(g.relativePath);
  const body = fresh.map((g) => `## Project Guidance: ${g.relativePath}\n\n${g.content}`).join("\n\n---\n\n");
  pi.sendMessage({ customType: MSG_TYPE_GUIDANCE, content: body, display: !!pi.getFlag(FLAG_DEBUG) });
}

async function loadGitContext(pi: ExtensionAPI): Promise<{ branch: string; commit: string } | null> {
  if (gitCache !== undefined) return gitCache;
  try {
    const [b, c] = await Promise.all([
      pi.exec("git", ["rev-parse", "--abbrev-ref", "HEAD"], { timeout: 5000 }),
      pi.exec("git", ["rev-parse", "--short", "HEAD"], { timeout: 5000 }),
    ]);
    const branch = b.stdout.trim() || "no-branch";
    const commit = c.stdout.trim() || "no-commit";
    gitCache = { branch: branch === "HEAD" ? "detached" : branch, commit };
  } catch {
    gitCache = null;
  }
  return gitCache;
}

export default function (pi: ExtensionAPI): void {
  pi.registerFlag(FLAG_DEBUG, { description: "Show injected cortex context messages", type: "boolean", default: false });

  pi.on("resources_discover", async () => ({
    directories: [join(CORTEX_ROOT, "skills"), join(CORTEX_ROOT, "agents")],
  }));

  pi.on("session_start", async () => {
    clearInjectionState();
    injectBootstrap(pi);
    const g = await loadGitContext(pi);
    if (g) pi.sendMessage({ customType: MSG_TYPE_GIT, content: `## Git Context\n- Branch: ${g.branch}\n- Commit: ${g.commit}`, display: !!pi.getFlag(FLAG_DEBUG) });
  });

  pi.on("session_compact", async () => {
    clearInjectionState();
    gitCache = undefined;
    injectBootstrap(pi);
    const g = await loadGitContext(pi);
    if (g) pi.sendMessage({ customType: MSG_TYPE_GIT, content: `## Git Context\n- Branch: ${g.branch}\n- Commit: ${g.commit}`, display: !!pi.getFlag(FLAG_DEBUG) });
  });

  pi.on("agent_end", async () => {
    clearInjectionState();
    gitCache = undefined;
  });

  pi.on("tool_call", async (event, ctx) => {
    handleToolCallGuidance(event, ctx, pi);
    if (isToolCallEventType("bash", event) && /\bgit\s+(checkout|switch|commit|merge|rebase|pull|reset|revert)\b/.test((event.input as any).command ?? "")) {
      gitCache = undefined;
    }
  });
}
