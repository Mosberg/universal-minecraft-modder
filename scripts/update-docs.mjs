#!/usr/bin/env node
// Documentation orchestrator.
//   node scripts/update-docs.mjs            regenerate every generated doc / AUTO block
//   node scripts/update-docs.mjs --check    fail (exit 1) if anything is out of date or unregistered (CI)
//   node scripts/update-docs.mjs --refresh  first refresh live data (versions + catalog), then regenerate
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { generateAll, registryProblems } from "./docs/generate.mjs";
import { abs, readText } from "./docs/lib.mjs";
import { refreshVersions } from "./docs/refresh-versions.mjs";
import { detectProject } from "./lib/project.mjs";
import { applyVersions } from "./lib/scaffold.mjs";

const args = new Set(process.argv.slice(2));
const check = args.has("--check");

if (args.has("--refresh")) {
  const v = await refreshVersions();
  console.log(`versions: Minecraft ${v.minecraft.release} / ${v.minecraft.snapshot}, Fabric API ${v.toolchain.fabricApi}, NeoForge ${v.toolchain.neoforge}`);
  // Keep the template's pinned defaults current (CI's template job verifies the bump in the refresh PR).
  const template = detectProject(abs("templates/multi-loader"));
  for (const change of applyVersions(template, v.toolchain)) console.log(`template: ${change}`);
  const r = spawnSync(process.execPath, ["scripts/refresh-catalog.mjs"], { stdio: "inherit", cwd: abs(".") });
  if (r.status) process.exit(r.status);
}

const problems = registryProblems();
const files = generateAll();
const stale = [];
for (const [file, content] of files) {
  const current = fs.existsSync(abs(file)) ? readText(file) : "";
  if (current === content) continue;
  stale.push(file);
  if (!check) fs.writeFileSync(abs(file), content);
}

if (check) {
  for (const p of problems) console.error(`docs: ${p}`);
  for (const f of stale) console.error(`docs: ${f} is out of date`);
  if (problems.length || stale.length) {
    console.error("Run `npm run docs:update` and commit the result.");
    process.exit(1);
  }
  console.log(`docs: ${files.size} generated files up to date, registry complete`);
} else {
  for (const p of problems) console.warn(`warn: ${p}`);
  console.log(stale.length ? `docs: updated ${stale.join(", ")}` : `docs: ${files.size} generated files already up to date`);
}
