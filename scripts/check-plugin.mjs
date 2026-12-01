#!/usr/bin/env node
// Lints the agent plugin pack: marketplace + plugin manifests, skills, agents, commands, MCP server.
// Runs in CI so a broken marketplace ("File not found: marketplace.json") can't ship again.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const warn = [];
const rel = p => path.relative(root, p).split(path.sep).join("/");

function json(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    errors.push(`${rel(file)}: ${error.code === "ENOENT" ? "missing" : `invalid JSON (${error.message})`}`);
    return undefined;
  }
}

function frontmatter(file) {
  const text = fs.readFileSync(file, "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) {
    errors.push(`${rel(file)}: missing YAML frontmatter`);
    return {};
  }
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([\w-]+):\s*(.*)$/.exec(line);
    if (kv) data[kv[1]] = kv[2].trim();
  }
  return data;
}

const pkg = json(path.join(root, "package.json"));
const marketplace = json(path.join(root, ".claude-plugin", "marketplace.json"));
const plugin = json(path.join(root, ".claude-plugin", "plugin.json"));

if (marketplace) {
  if (!/^[a-z0-9-]+$/.test(marketplace.name ?? "")) errors.push("marketplace.json: name must be kebab-case");
  if (!marketplace.owner?.name) errors.push("marketplace.json: owner.name is required");
  if (!Array.isArray(marketplace.plugins) || !marketplace.plugins.length) errors.push("marketplace.json: plugins[] is empty");
  for (const entry of marketplace.plugins ?? []) {
    if (!entry.name) errors.push("marketplace.json: plugin entry without name");
    if (typeof entry.source === "string") {
      if (!entry.source.startsWith("./")) errors.push(`marketplace.json: relative source must start with ./ (${entry.source})`);
      const dir = path.resolve(root, entry.source);
      const manifest = path.join(dir, ".claude-plugin", "plugin.json");
      if (!fs.existsSync(manifest)) errors.push(`marketplace.json: ${entry.name} source has no .claude-plugin/plugin.json`);
      else if (json(manifest)?.name !== entry.name) errors.push(`marketplace.json: ${entry.name} does not match plugin.json name`);
    }
    if (plugin && entry.version && entry.version !== plugin.version) errors.push(`marketplace.json: version ${entry.version} != plugin.json ${plugin.version}`);
  }
}

if (plugin) {
  if (!/^[a-z0-9-]+$/.test(plugin.name ?? "")) errors.push("plugin.json: name must be kebab-case");
  if (pkg && plugin.version !== pkg.version) errors.push(`plugin.json version ${plugin.version} != package.json ${pkg.version}`);
  for (const [name, server] of Object.entries(plugin.mcpServers ?? {})) {
    for (const arg of server.args ?? []) {
      const local = String(arg).replace("${CLAUDE_PLUGIN_ROOT}", root);
      if (String(arg).includes("${CLAUDE_PLUGIN_ROOT}") && !fs.existsSync(local)) errors.push(`plugin.json: MCP server ${name} points to missing ${arg}`);
    }
  }
}

const skillsDir = path.join(root, "skills");
const skills = fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir, { withFileTypes: true }) : [];
for (const entry of skills) {
  if (!entry.isDirectory()) {
    errors.push(`skills/${entry.name}: skills must be folders (skills/<name>/SKILL.md)`);
    continue;
  }
  const file = path.join(skillsDir, entry.name, "SKILL.md");
  if (!fs.existsSync(file)) {
    errors.push(`skills/${entry.name}: missing SKILL.md`);
    continue;
  }
  const fm = frontmatter(file);
  if (fm.name !== entry.name) errors.push(`${rel(file)}: name "${fm.name}" must equal folder "${entry.name}"`);
  if (!fm.description) errors.push(`${rel(file)}: description is required`);
  else if (fm.description.length > 1024) errors.push(`${rel(file)}: description longer than 1024 chars`);
}

for (const dir of ["agents", "commands"]) {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) continue;
  for (const file of fs.readdirSync(full).filter(f => f.endsWith(".md"))) {
    const fm = frontmatter(path.join(full, file));
    if (!fm.description) errors.push(`${dir}/${file}: description is required`);
    if (dir === "agents" && !fm.name) errors.push(`${dir}/${file}: name is required`);
  }
}

if (!skills.length) warn.push("no skills found");
for (const w of warn) console.warn(`warn: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`error: ${e}`);
  process.exit(1);
}
console.log(`plugin pack OK: ${skills.length} skills, ${fs.readdirSync(path.join(root, "agents")).length} agents, ${fs.readdirSync(path.join(root, "commands")).length} commands`);
