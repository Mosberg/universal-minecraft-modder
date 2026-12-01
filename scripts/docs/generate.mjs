// Computes every generated doc file and AUTO block from repository data. Pure: no network, no writes.
// Used by scripts/update-docs.mjs (write / --check).
import path from "node:path";
import { renderCatalog } from "../gen-catalog-docs.mjs";
import { loadCatalog, entryStatus } from "../lib/catalog.mjs";
import { TOOLS } from "../mcp-server.mjs";
import { GENERATED_NOTE, badge, exists, frontmatter, hasBlock, linkFrom, listFiles, readJson, readText, replaceBlock, table } from "./lib.mjs";

const PRIORITY_COLOR = { P1: "red", P2: "orange", P3: "lightgrey" };
const STATUS_ICON = { todo: "⬜", "in-progress": "🟨", done: "✅", "out-of-scope": "⛔" };

function context() {
  const pkg = readJson("package.json");
  const backlog = readJson("data/backlog.json");
  const versions = readJson("data/versions.json");
  const docs = readJson("data/docs.json");
  const catalog = loadCatalog();
  const skills = listFiles("skills", p => p.endsWith("/SKILL.md")).map(p => ({ path: p, ...frontmatter(readText(p)) }));
  const agents = listFiles("agents", p => p.endsWith(".md")).map(p => ({ path: p, ...frontmatter(readText(p)) }));
  const commands = listFiles("commands", p => p.endsWith(".md")).map(p => ({ path: p, name: path.posix.basename(p, ".md"), ...frontmatter(readText(p)) }));
  TITLES = new Map([
    ...docs.sections.flatMap(sct => sct.pages.map(p => [p.path, p.title])),
    ...skills.map(sk => [sk.path, `Skill: ${sk.name}`]),
    ...commands.map(c => [c.path, `Command: /${c.name}`]),
    ...agents.map(a => [a.path, `Agent: ${a.name}`])
  ]);
  return { pkg, backlog, versions, docs, catalog, skills, agents, commands };
}

// ------------------------------------------------------------------ versions / status banners

function statusBanner(v, extra = "") {
  const t = v.toolchain;
  return [
    `> [!NOTE]`,
    `> **Status, verified ${v.checkedAt}.** Latest Minecraft release: **${v.minecraft.release}** (${v.minecraft.releaseDate}); latest`,
    `> snapshot: ${v.minecraft.snapshot}. Current toolchain: Java ${t.java}, Gradle ${t.gradle}, Fabric Loom ${t.loom}`,
    `> (\`net.fabricmc.fabric-loom\`), Fabric Loader ${t.fabricLoader}, Fabric API ${t.fabricApi}, NeoForge ${t.neoforge} with`,
    `> ModDevGradle ${t.moddev}, Forge ${t.forge} with ForgeGradle ${t.forgeGradle}. Versions in the text below are minimums or`,
    `> were correct when researched; for live values run \`node scripts/umm.mjs versions --mc ${v.minecraft.release}\`.${extra ? `\n> ${extra}` : ""}`
  ].join("\n");
}

function stackTable(v) {
  const t = v.toolchain;
  return table(
    ["Layer", "Choice", `Current (${v.checkedAt})`],
    [
      ["Game and runtime", `Minecraft Java **${v.minecraft.release}**; 1.20.1/1.21.x branches only when needed`, `JDK **${t.java}**`],
      ["Build", "Gradle wrapper + foojay toolchain resolver", `Gradle **${t.gradle}**`],
      ["Fabric", "`net.fabricmc.fabric-loom`, no mappings", `Loom **${t.loom}**, Loader **${t.fabricLoader}**, API **${t.fabricApi}**`],
      ["NeoForge", "ModDevGradle", `NeoForge **${t.neoforge}**, MDG **${t.moddev}**`],
      ["Forge (optional)", "ForgeGradle 7", `Forge **${t.forge}**, FG **${t.forgeGradle}**`],
      ["Multi-loader layout", "`common` + loaders + ServiceLoader (MultiLoader-Template pattern; this repo's template)", "-"],
      ["Multi-version", "Stonecutter or Architectury Loom", "-"],
      ["Bytecode", "MixinExtras (bundled), access wideners / transformers", "-"],
      ["IDE", "VS Code + this extension + Java pack, or IntelliJ IDEA 2025.3+ with MCDev", "-"],
      ["Verification", "`umm validate`, datagen, GameTest, `runServer`/`runClient`, spark", "-"],
      ["AI tooling", "This repo's agent plugin (skills, agents, MCP)", "-"],
      ["Release", "mod-publish-plugin or mc-publish → Modrinth, CurseForge, GitHub", "-"]
    ]
  );
}

// ------------------------------------------------------------------ backlog docs

let TITLES = new Map();
/** Human title for a repo doc: registered title, skill/command name, else the path. */
const titleOf = doc => TITLES.get(doc) ?? doc;
const docLink = (from, doc) => `[${titleOf(doc)}](${linkFrom(from, doc)})`;

function itemLine(item, from, checkbox = true) {
  const box = checkbox ? `- [${item.status === "done" ? "x" : " "}] ` : "- ";
  const tags = [`\`${item.id}\``, item.priority, item.effort && `effort ${item.effort}`].filter(Boolean).join(" · ");
  const lines = [`${box}**${item.title}** — ${tags}`];
  if (item.why) lines.push(`  - ${item.why}`);
  for (const a of item.acceptance ?? []) lines.push(`  - [${item.status === "done" ? "x" : " "}] ${a}`);
  if (item.sources?.length) lines.push(`  - Sources: ${item.sources.map(s => `${docLink(from, s.doc)}${s.section ? ` (${s.section})` : ""}`).join("; ")}`);
  return lines.join("\n");
}

function backlogStats(backlog) {
  const items = backlog.items;
  const count = s => items.filter(i => i.status === s).length;
  return { total: items.length, todo: count("todo") + count("in-progress"), done: count("done"), oos: count("out-of-scope"), p1: items.filter(i => i.priority === "P1" && i.status === "todo").length };
}

function renderTodo(ctx) {
  const from = "dev_docs/TODO.md";
  const { backlog } = ctx;
  const s = backlogStats(backlog);
  const out = [
    GENERATED_NOTE,
    "",
    "# TODO",
    "",
    [badge("open", s.todo, "orange"), badge("P1 open", s.p1, "red"), badge("done", s.done, "brightgreen"), badge("reviewed", backlog.reviewedAt, "blue")].join(" "),
    "",
    "Actionable checklist generated from [`data/backlog.json`](../data/backlog.json). The _why_ and the sources",
    "for each item are in [MISSING.md](MISSING.md); the sequencing is in [PLAN.md](PLAN.md).",
    "",
    "> [!TIP]",
    "> To change an item, edit `data/backlog.json` and run `npm run docs:update`. Set `status` to `in-progress`,",
    "> `done` or `out-of-scope`; the checkboxes below follow automatically.",
    ""
  ];
  for (const m of backlog.milestones) {
    const items = backlog.items.filter(i => i.milestone === m.id && i.status !== "out-of-scope" && !i.id.startsWith("DONE-"));
    if (!items.length) continue;
    const open = items.filter(i => i.status !== "done").length;
    out.push(`## ${m.id === "later" ? "Later" : `Milestone ${m.id}`}: ${m.title} (${open} open)`, "", `_${m.goal}_`, "");
    for (const area of Object.keys(backlog.areas)) {
      const inArea = items.filter(i => i.area === area).sort((a, b) => a.priority.localeCompare(b.priority) || a.id.localeCompare(b.id));
      if (!inArea.length) continue;
      out.push(`### ${backlog.areas[area]}`, "", ...inArea.map(i => itemLine(i, from)), "");
    }
  }
  return out.join("\n").trimEnd() + "\n";
}

function renderMissing(ctx) {
  const from = "dev_docs/MISSING.md";
  const { backlog } = ctx;
  const s = backlogStats(backlog);
  const bySource = new Map();
  for (const item of backlog.items) {
    for (const src of item.sources ?? []) {
      if (!bySource.has(src.doc)) bySource.set(src.doc, []);
      bySource.get(src.doc).push({ item, section: src.section });
    }
  }
  const areaCounts = Object.entries(backlog.areas)
    .map(([k, label]) => [label, backlog.items.filter(i => i.area === k && (i.status === "todo" || i.status === "in-progress")).length])
    .filter(([, n]) => n);
  const out = [
    GENERATED_NOTE,
    "",
    "# Gap Analysis: Documented but Not Implemented",
    "",
    [badge("gaps open", s.todo, "orange"), badge("implemented", s.done, "brightgreen"), badge("out of scope", s.oos, "lightgrey"), badge("reviewed", backlog.reviewedAt, "blue")].join(" "),
    "",
    `Every Markdown file in this repository was read on ${backlog.reviewedAt}. This page lists what those documents`,
    "describe — tools, code, patterns, workflows — that the repository does **not** implement yet, grouped by the",
    "document that describes it. Status and planning live in [`data/backlog.json`](../data/backlog.json);",
    "see [TODO.md](TODO.md) for the checklist and [PLAN.md](PLAN.md) for sequencing.",
    "",
    "```mermaid",
    "pie showData title Open gaps by area",
    ...areaCounts.map(([label, n]) => `    "${label}" : ${n}`),
    "```",
    "",
    "## Summary",
    "",
    table(
      ["ID", "Gap", "Area", "Priority", "Milestone", "Status"],
      backlog.items
        .filter(i => i.status === "todo" || i.status === "in-progress")
        .sort((a, b) => a.priority.localeCompare(b.priority) || a.id.localeCompare(b.id))
        .map(i => [`\`${i.id}\``, i.title, backlog.areas[i.area], i.priority, i.milestone, `${STATUS_ICON[i.status]} ${i.status}`])
    ),
    "",
    "## By source document",
    ""
  ];
  for (const [doc, refs] of [...bySource].sort((a, b) => a[0].localeCompare(b[0]))) {
    const open = refs.filter(r => r.item.status === "todo" || r.item.status === "in-progress");
    if (!open.length) continue;
    out.push(`### ${docLink(from, doc)}`, "");
    out.push(table(["ID", "Gap", "Where in the doc", "Why it matters"], open.map(r => [`\`${r.item.id}\``, r.item.title, r.section ?? "-", r.item.why])), "");
  }
  out.push("## Already implemented", "", "Items the docs list as missing or recommended that this repository now provides:", "");
  out.push(table(["ID", "Item", "Where"], backlog.items.filter(i => i.status === "done").map(i => [`\`${i.id}\``, i.title, i.why])), "");
  out.push("## Out of scope", "", "Described in the docs but deliberately not planned for a Minecraft Java toolkit:", "");
  out.push(table(["ID", "Topic", "Reason", "Source"], backlog.items.filter(i => i.status === "out-of-scope").map(i => [`\`${i.id}\``, i.title, i.why, i.sources.map(x => docLink(from, x.doc)).join(", ")])), "");
  return out.join("\n").trimEnd() + "\n";
}

function renderPlanBlocks(ctx, text) {
  const { backlog } = ctx;
  const rows = backlog.milestones.map(m => {
    const items = backlog.items.filter(i => i.milestone === m.id && i.status !== "out-of-scope" && !i.id.startsWith("DONE-"));
    const done = items.filter(i => i.status === "done").length;
    const pct = items.length ? Math.round((done / items.length) * 100) : 0;
    return [`**${m.id}**`, m.title, m.goal, `${done}/${items.length}`, badge("progress", `${pct}%`, pct === 100 ? "brightgreen" : pct ? "yellow" : "lightgrey")];
  });
  let t = replaceBlock(text, "milestones", table(["Milestone", "Theme", "Goal", "Done", "Progress"], rows));
  const flow = ["```mermaid", "flowchart LR"];
  backlog.milestones.forEach((m, i) => {
    const open = backlog.items.filter(x => x.milestone === m.id && (x.status === "todo" || x.status === "in-progress")).length;
    flow.push(`    M${i}["${m.id === "later" ? "Later" : m.id}: ${m.title}<br/>${open} open"]`);
    if (i) flow.push(`    M${i - 1} --> M${i}`);
  });
  flow.push("```");
  t = replaceBlock(t, "roadmap-flow", flow.join("\n"));
  const p1 = backlog.items.filter(i => i.priority === "P1" && i.status === "todo");
  t = replaceBlock(t, "next-up", p1.map(i => `1. \`${i.id}\` **${i.title}** (milestone ${i.milestone}) — ${i.acceptance[0] ?? i.why}`).join("\n") || "_No open P1 items._");
  return t;
}

// ------------------------------------------------------------------ README blocks

function readmeBlocks(ctx, text) {
  const { pkg, skills, agents, commands } = ctx;
  const keys = Object.fromEntries((pkg.contributes.keybindings ?? []).map(k => [k.command, k.key]));
  const cmdRows = pkg.contributes.commands
    .filter(c => !(pkg.contributes.menus?.commandPalette ?? []).some(m => m.command === c.command && m.when === "false"))
    .map(c => [c.title, `\`${c.command}\``, keys[c.command] ? `\`${keys[c.command].replace(/ctrl/g, "Ctrl").replace(/alt/g, "Alt").replace(/\+(\w)$/, (_, k) => `+${k.toUpperCase()}`)}\`` : ""]);
  let t = replaceBlock(text, "commands", table(["Command (category \"Minecraft\")", "ID", "Keys"], cmdRows));

  const settingRows = [];
  for (const group of pkg.contributes.configuration) {
    for (const [key, def] of Object.entries(group.properties)) {
      const dflt = def.default === "" ? '`""`' : `\`${JSON.stringify(def.default)}\``;
      const desc = (def.markdownDescription ?? def.description ?? "").replace(/\n/g, " ");
      settingRows.push([`\`${key}\``, group.title, dflt, desc]);
    }
  }
  t = replaceBlock(t, "settings", table(["Setting", "Group", "Default", "Description"], settingRows));

  const pluginRows = [
    ...skills.map(s => ["Skill", `[\`${s.name}\`](${s.path})`, s.description]),
    ...agents.map(a => ["Agent", `[\`${a.name}\`](${a.path})`, a.description]),
    ...commands.map(c => ["Command", `[\`/${c.name}\`](${c.path})`, c.description])
  ];
  t = replaceBlock(t, "plugin", table(["Type", "Name", "What it does"], pluginRows));
  t = replaceBlock(t, "mcp-tools", table(["Tool", "Description"], TOOLS.map(tool => [`\`${tool.name}\``, tool.description])));
  const v = ctx.versions;
  t = replaceBlock(t, "verified", `The bundled multi-loader template targets **Minecraft ${v.minecraft.release}** (verified ${v.checkedAt}) with Gradle ${v.toolchain.gradle}, Fabric Loom ${v.toolchain.loom}, Fabric API ${v.toolchain.fabricApi}, NeoForge ${v.toolchain.neoforge} with ModDevGradle ${v.toolchain.moddev}, and Java ${v.toolchain.java}. \`umm new\` resolves the newest versions live.`);
  return t;
}

// ------------------------------------------------------------------ dev_docs hub

function hubBlocks(ctx, text) {
  const from = "dev_docs/README.md";
  const { docs, backlog, catalog, skills, versions } = ctx;
  const s = backlogStats(backlog);
  const active = catalog.entries.filter(e => !["archived", "superseded"].includes(entryStatus(e))).length;
  let t = replaceBlock(text, "stats", [
    badge("Minecraft", versions.minecraft.release, "62B47A"),
    badge("Java", versions.toolchain.java, "E76F00"),
    badge("verified", versions.checkedAt, "blue"),
    badge("docs", docs.sections.reduce((n, sct) => n + sct.pages.length, 0), "informational"),
    badge("skills", skills.length, "8A2BE2"),
    badge("MCP tools", TOOLS.length, "8A2BE2"),
    badge("catalog", `${active} active / ${catalog.entries.length}`, "success"),
    badge("backlog", `${s.todo} open · ${s.done} done`, "orange")
  ].join("\n"));
  const sections = docs.sections.map(sct => [
    `### ${sct.title}`,
    "",
    table(["Document", "What it is"], sct.pages.map(p => [`[${p.title}](${linkFrom(from, p.path)})`, p.description]))
  ].join("\n"));
  t = replaceBlock(t, "index", sections.join("\n\n"));
  return t;
}

// ------------------------------------------------------------------ docs automation page

function automationBlocks(ctx, text) {
  const scripts = Object.entries(ctx.pkg.scripts).filter(([k]) => /^(docs|catalog|lint:docs)/.test(k));
  return replaceBlock(text, "scripts", table(["npm script", "Runs"], scripts.map(([k, v]) => [`\`npm run ${k}\``, `\`${v}\``])));
}

// ------------------------------------------------------------------ registry check

export function registryProblems(ctx = context()) {
  const registered = new Set(ctx.docs.sections.flatMap(s => s.pages.map(p => p.path)));
  const problems = [];
  for (const p of registered) if (!exists(p)) problems.push(`data/docs.json lists ${p}, which does not exist`);
  for (const f of listFiles("dev_docs", p => p.endsWith(".md"))) if (!registered.has(f)) problems.push(`${f} is not registered in data/docs.json`);
  return problems;
}

/** @returns {Map<string,string>} repo-relative path -> expected content */
export function generateAll() {
  const ctx = context();
  const files = new Map();
  files.set("dev_docs/OPENSOURCE.md", renderCatalog());
  files.set("dev_docs/TODO.md", renderTodo(ctx));
  files.set("dev_docs/MISSING.md", renderMissing(ctx));
  files.set("dev_docs/PLAN.md", renderPlanBlocks(ctx, readText("dev_docs/PLAN.md")));
  files.set("README.md", readmeBlocks(ctx, readText("README.md")));
  files.set("dev_docs/README.md", hubBlocks(ctx, readText("dev_docs/README.md")));
  files.set("dev_docs/DOCS_AUTOMATION.md", automationBlocks(ctx, readText("dev_docs/DOCS_AUTOMATION.md")));
  let components = replaceBlock(readText("dev_docs/COMPONENTS.md"), "stack", stackTable(ctx.versions));
  components = replaceBlock(components, "status", statusBanner(ctx.versions));
  files.set("dev_docs/COMPONENTS.md", components);
  for (const f of listFiles("dev_docs/knowledge-base", p => p.endsWith(".md"))) {
    const text = readText(f);
    if (!hasBlock(text, "status")) continue;
    const background = /Production_Software|Architecture_and_Engineering/.test(f);
    const extra = background
      ? "This article is background reading; the Minecraft-specific guidance in `skills/` takes precedence."
      : '"`um`" commands refer to the separate [rehan-remade/universal-modder](https://github.com/rehan-remade/universal-modder) CLI; this repository\'s equivalents are `umm validate`, `umm versions` and `umm new`.';
    files.set(f, replaceBlock(text, "status", statusBanner(ctx.versions, extra)));
  }
  return files;
}
