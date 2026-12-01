// Refresh data/versions.json: latest Minecraft release/snapshot (Mojang manifest) and the newest
// toolchain for the release (scripts/lib/versions.mjs). Network required; used by `npm run docs:refresh`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveVersions } from "../lib/versions.mjs";
import { abs } from "./lib.mjs";

const MANIFEST = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json";

export async function refreshVersions() {
  const res = await fetch(MANIFEST, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Mojang manifest HTTP ${res.status}`);
  const manifest = await res.json();
  const release = manifest.latest.release;
  const snapshot = manifest.latest.snapshot;
  const dated = id => manifest.versions.find(v => v.id === id)?.releaseTime?.slice(0, 10);
  const toolchain = await resolveVersions(release);
  const failed = Object.keys(toolchain.errors ?? {}).filter(k => ["gradle", "loom", "fabricLoader", "fabricApi", "moddev", "neoforge"].includes(k));
  if (failed.length) throw new Error(`Could not resolve: ${failed.join(", ")}`);
  const data = {
    checkedAt: new Date().toISOString().slice(0, 10),
    minecraft: { release, releaseDate: dated(release), snapshot, snapshotDate: dated(snapshot) },
    toolchain: {
      java: toolchain.java,
      gradle: toolchain.gradle,
      loom: toolchain.loom,
      fabricLoader: toolchain.fabricLoader,
      fabricApi: toolchain.fabricApi,
      neoforge: toolchain.neoforge,
      moddev: toolchain.moddev,
      forge: toolchain.forge,
      forgeGradle: toolchain.forgeGradle
    }
  };
  fs.writeFileSync(abs("data/versions.json"), JSON.stringify(data, null, 2) + "\n");
  return data;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  refreshVersions().then(d => console.log(`data/versions.json: Minecraft ${d.minecraft.release} (${d.minecraft.snapshot}) checked ${d.checkedAt}`));
}
