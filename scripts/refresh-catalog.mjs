#!/usr/bin/env node
// Refresh data/catalog.json `meta` (stars, last push, archived, license) from GitHub and GitLab.
// Uses GITHUB_TOKEN / GH_TOKEN when set (5000 req/h); otherwise the unauthenticated limit (60 req/h).
import fs from "node:fs";
import { defaultCatalogPath, parseRepo } from "./lib/catalog.mjs";

const file = process.argv[2] ?? defaultCatalogPath();
const catalog = JSON.parse(fs.readFileSync(file, "utf8"));
const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
const headers = { "User-Agent": "universal-minecraft-modder-catalog", Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };

async function fetchMeta(repo) {
  if (repo.host === "github") {
    const res = await fetch(`https://api.github.com/repos/${repo.path}`, { headers, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    const d = await res.json();
    if (d.full_name.toLowerCase() !== repo.path.toLowerCase()) console.warn(`moved: ${repo.path} -> ${d.full_name}`);
    const license = d.license?.spdx_id;
    return { stars: d.stargazers_count, lastPush: d.pushed_at, archived: d.archived, license: license && license !== "NOASSERTION" ? license : license === "NOASSERTION" ? "custom" : undefined, description: d.description ?? undefined };
  }
  const res = await fetch(`https://gitlab.com/api/v4/projects/${encodeURIComponent(repo.path)}?license=true`, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`GitLab ${res.status}`);
  const d = await res.json();
  return { stars: d.star_count, lastPush: d.last_activity_at, archived: d.archived, license: d.license?.key?.toUpperCase(), description: d.description ?? undefined };
}

let failures = 0;
for (const entry of catalog.entries) {
  const repo = parseRepo(entry.repo);
  if (!repo) continue;
  try {
    entry.meta = await fetchMeta(repo);
  } catch (error) {
    failures++;
    console.error(`${entry.id}: ${error.message}`);
  }
}
catalog.refreshedAt = new Date().toISOString();
fs.writeFileSync(file, JSON.stringify(catalog, null, 2) + "\n");
console.log(`Refreshed ${catalog.entries.filter(e => e.repo).length - failures} repositories (${failures} failed) -> ${file}`);
process.exit(failures ? 1 : 0);
