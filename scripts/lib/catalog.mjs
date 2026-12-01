// Curated open-source Minecraft modding catalog (data/catalog.json): status, search, links.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Catalog bundled with this repository. Resolved lazily; the VS Code extension passes its own path. */
export function defaultCatalogPath() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "data", "catalog.json");
}

/**
 * @typedef {{ id:string, name:string, category:string, repo?:string, url?:string, summary:string, loaders?:string[],
 *   studyFor?:string[], recommended?:boolean, note?:string, supersededBy?:string, statusOverride?:string,
 *   meta?:{ stars?:number, lastPush?:string, archived?:boolean, license?:string, description?:string } }} Entry
 * @typedef {{ categories:{id:string,title:string,emoji:string}[], entries:Entry[], excluded:{name:string,reason:string}[], refreshedAt?:string }} Catalog
 */

/** @returns {Catalog} */
export function loadCatalog(file = defaultCatalogPath()) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** "github:owner/name" -> { host, path, url } */
export function parseRepo(repo) {
  if (!repo) return undefined;
  const [host, repoPath] = repo.split(":");
  const base = host === "gitlab" ? "https://gitlab.com/" : "https://github.com/";
  return { host, path: repoPath, url: base + repoPath };
}

/** Primary link: the source repository, else the curated URL. */
export function entryUrl(entry) {
  return parseRepo(entry.repo)?.url ?? entry.url;
}

const DAY = 86_400_000;

/**
 * active | maintenance | stale | superseded | archived | link
 * @param {Entry} entry
 */
export function entryStatus(entry, now = Date.now()) {
  if (entry.meta?.archived) return "archived";
  if (entry.statusOverride) return entry.statusOverride;
  if (entry.supersededBy) return "superseded";
  if (!entry.repo) return "link";
  if (entry.meta?.lastPush && now - Date.parse(entry.meta.lastPush) > 365 * DAY) return "stale";
  return "active";
}

/**
 * Search the catalog. Inactive entries (archived/superseded) are excluded unless includeInactive.
 * @param {Catalog} catalog
 * @param {{ query?:string, category?:string, loader?:string, includeInactive?:boolean, recommendedOnly?:boolean, limit?:number }} [options]
 */
export function searchCatalog(catalog, options = {}) {
  const terms = String(options.query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const results = [];
  for (const entry of catalog.entries) {
    const status = entryStatus(entry);
    if (!options.includeInactive && (status === "archived" || status === "superseded")) continue;
    if (options.category && entry.category !== options.category) continue;
    if (options.loader && entry.loaders && !entry.loaders.includes(options.loader)) continue;
    if (options.recommendedOnly && !entry.recommended) continue;
    const haystack = [entry.name, entry.id, entry.summary, entry.note, entry.category, ...(entry.studyFor ?? []), ...(entry.loaders ?? []), entry.meta?.description]
      .join(" ")
      .toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (!haystack.includes(term)) {
        score = -1;
        break;
      }
      score += entry.name.toLowerCase().includes(term) ? 3 : (entry.studyFor ?? []).join(" ").toLowerCase().includes(term) ? 2 : 1;
    }
    if (score < 0) continue;
    if (entry.recommended) score += 1;
    results.push({ ...entry, status, link: entryUrl(entry), score });
  }
  results.sort((a, b) => b.score - a.score || (b.meta?.stars ?? 0) - (a.meta?.stars ?? 0));
  return options.limit ? results.slice(0, options.limit) : results;
}
