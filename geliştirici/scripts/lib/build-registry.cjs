// build-registry.js — F-23 / N7 — parse SKILL.md frontmatter and emit
// .cortex/skill-registry.json. Invoked by geliştirici/scripts/build-registry.sh.
// Generated, NEVER hand-maintained (hand-written registries drift; a generator
// cannot — audit principle: generated > hand).
//
// Optional frontmatter fields consumed:
//   name        (required) — skill name
//   description (required) — one-line intent
//   cost-tier   (optional, F-42: low|medium|high — feeds cost-awareness.md)
//   inputs      (optional, list)
//   outputs     (optional, list)
//   next        (optional, list — downstream skills this skill chains to)

const fs = require("fs");
const path = require("path");

function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const fm = {};
  let cur = null;
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (kv && !line.startsWith(" ")) {
      let v = kv[2].trim();
      if (v === ">" || v === "|") { cur = kv[1]; fm[cur] = ""; continue; }
      if (v.startsWith("[") || v.endsWith("]")) {
        v = v.replace(/[\[\]]/g, "")
             .split(",")
             .map((s) => s.trim().replace(/^["']|["']$/g, ""))
             .filter(Boolean);
      } else if (v && (v[0] === '"' || v[0] === "'" || v[0] === "`")) {
        v = v.replace(/^["'`]|["'`]$/g, "");
      }
      fm[kv[1]] = v;
      cur = null;
    } else if (cur && line.trim()) {
      fm[cur] = fm[cur] ? fm[cur] + " " + line.trim() : line.trim();
    }
  }
  return fm;
}

function truncateAtWord(str, max) {
  const s = str.trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut) + "…";
}

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name === "SKILL.md") out.push(p);
  }
  return out;
}

const skills = walk("skills").sort();
const registry = skills.map((rel) => {
  const text = fs.readFileSync(rel, "utf8");
  const fm = parseFrontmatter(text);
  return {
    path: rel.replace(/\\/g, "/"),
    name: fm.name || path.basename(path.dirname(rel)),
    description: truncateAtWord(typeof fm.description === "string" ? fm.description : "", 200),
    "cost-tier": fm["cost-tier"] || null,
    inputs: Array.isArray(fm.inputs) ? fm.inputs : null,
    outputs: Array.isArray(fm.outputs) ? fm.outputs : null,
    next: Array.isArray(fm.next) ? fm.next : null,
  };
});
fs.mkdirSync(".cortex", { recursive: true });
fs.writeFileSync(
  ".cortex/skill-registry.json",
  JSON.stringify({ generated: new Date().toISOString(), count: registry.length, skills: registry }, null, 2)
);
console.log("  generated .cortex/skill-registry.json — " + registry.length + " skills");