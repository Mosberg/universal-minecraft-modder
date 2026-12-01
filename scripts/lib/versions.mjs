// Live version resolution from the official Fabric, NeoForged, MinecraftForge, Modrinth and Gradle endpoints.
import { compareVersions, javaForMinecraft } from "./util.mjs";

const USER_AGENT = "universal-minecraft-modder (+https://github.com/Mosberg/universal-minecraft-modder)";

export const ENDPOINTS = {
  fabricGame: "https://meta.fabricmc.net/v2/versions/game",
  fabricLoader: "https://meta.fabricmc.net/v2/versions/loader",
  fabricApi: mc =>
    `https://api.modrinth.com/v2/project/fabric-api/version?game_versions=${encodeURIComponent(JSON.stringify([mc]))}&loaders=${encodeURIComponent('["fabric"]')}`,
  loom: "https://maven.fabricmc.net/net/fabricmc/fabric-loom/net.fabricmc.fabric-loom.gradle.plugin/maven-metadata.xml",
  neoforge: "https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml",
  moddev: "https://maven.neoforged.net/releases/net/neoforged/moddev/net.neoforged.moddev.gradle.plugin/maven-metadata.xml",
  forge: "https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json",
  forgeGradle: "https://maven.minecraftforge.net/net/minecraftforge/gradle/net.minecraftforge.gradle.gradle.plugin/maven-metadata.xml",
  gradle: "https://services.gradle.org/versions/current"
};

/** Version components and the gradle.properties keys each one may live under (first = canonical). */
export const VERSION_KEYS = {
  loom: ["loom_version", "fabric_loom_version"],
  fabricLoader: ["fabric_loader_version", "loader_version"],
  fabricApi: ["fabric_api_version", "fabric_version"],
  moddev: ["moddev_version", "neo_moddev_version", "mdg_version"],
  neoforge: ["neoforge_version", "neo_version"],
  forge: ["forge_version"],
  forgeGradle: ["forgegradle_version", "forge_gradle_version"]
};

export const COMPONENT_LABELS = {
  minecraft: "Minecraft",
  java: "Java",
  gradle: "Gradle",
  loom: "Fabric Loom",
  fabricLoader: "Fabric Loader",
  fabricApi: "Fabric API",
  moddev: "NeoForge ModDevGradle",
  neoforge: "NeoForge",
  forge: "Forge",
  forgeGradle: "ForgeGradle"
};

async function request(url, timeoutMs) {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "*/*" },
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.text();
}

const json = async (url, t) => JSON.parse(await request(url, t));

function mavenRelease(xml) {
  return /<release>([^<]+)<\/release>/.exec(xml)?.[1] ?? /<latest>([^<]+)<\/latest>/.exec(xml)?.[1];
}

function mavenVersions(xml) {
  return [...xml.matchAll(/<version>([^<]+)<\/version>/g)].map(m => m[1]);
}

/** NeoForge version prefix for a Minecraft version: 1.21.1 -> "21.1.", 26.3 -> "26.3.0.". */
export function neoforgePrefix(mc) {
  const parts = String(mc).split(".");
  if (parts[0] === "1") return `${parts[1]}.${parts[2] ?? "0"}.`;
  return `${parts[0]}.${parts[1] ?? "0"}.${parts[2] ?? "0"}.`;
}

/** Minecraft versions known to Fabric meta, newest first. */
export async function fetchMinecraftVersions({ timeoutMs = 15000, includeSnapshots = false } = {}) {
  const list = await json(ENDPOINTS.fabricGame, timeoutMs);
  return list.filter(v => includeSnapshots || v.stable).map(v => ({ version: v.version, stable: v.stable }));
}

/**
 * Resolve the newest toolchain for a Minecraft version. Every lookup is independent;
 * failures are reported in `errors` instead of failing the whole call.
 */
export async function resolveVersions(mc, { timeoutMs = 15000 } = {}) {
  const lookups = {
    gradle: async () => (await json(ENDPOINTS.gradle, timeoutMs)).version,
    loom: async () => mavenRelease(await request(ENDPOINTS.loom, timeoutMs)),
    fabricLoader: async () => {
      const list = await json(ENDPOINTS.fabricLoader, timeoutMs);
      return (list.find(v => v.stable) ?? list[0])?.version;
    },
    fabricApi: async () => (await json(ENDPOINTS.fabricApi(mc), timeoutMs))[0]?.version_number,
    moddev: async () => mavenRelease(await request(ENDPOINTS.moddev, timeoutMs)),
    neoforge: async () => {
      const prefix = neoforgePrefix(mc);
      const all = mavenVersions(await request(ENDPOINTS.neoforge, timeoutMs)).filter(v => v.startsWith(prefix));
      const stable = all.filter(v => !/alpha|snapshot/i.test(v));
      return (stable.length ? stable : all).sort(compareVersions).at(-1);
    },
    forge: async () => {
      const promos = (await json(ENDPOINTS.forge, timeoutMs)).promos ?? {};
      const build = promos[`${mc}-recommended`] ?? promos[`${mc}-latest`];
      return build; // Forge MDKs store the build only (forge_version=66.1.9) next to minecraft_version
    },
    forgeGradle: async () => mavenRelease(await request(ENDPOINTS.forgeGradle, timeoutMs))
  };

  const names = Object.keys(lookups);
  const settled = await Promise.allSettled(names.map(name => lookups[name]()));
  const result = { minecraft: mc, java: String(javaForMinecraft(mc) ?? ""), errors: {}, resolvedAt: new Date().toISOString() };
  settled.forEach((outcome, i) => {
    const name = names[i];
    if (outcome.status === "fulfilled" && outcome.value) result[name] = String(outcome.value);
    else result.errors[name] = outcome.status === "rejected" ? String(outcome.reason?.message ?? outcome.reason) : `No ${COMPONENT_LABELS[name]} build for ${mc}`;
  });
  return result;
}

/**
 * Compare a project's pinned versions with resolved ones.
 * @returns {Array<{component:string,label:string,key?:string,current?:string,latest?:string,status:"ok"|"outdated"|"ahead"|"missing"|"unknown"}>}
 */
export function planUpdates(project, latest) {
  const props = project.properties ?? {};
  const rows = [];
  const pushRow = (component, key, current) => {
    const target = latest[component];
    let status = "unknown";
    if (current && target) {
      const cmp = compareVersions(current, target);
      status = cmp < 0 ? "outdated" : cmp > 0 ? "ahead" : "ok";
    } else if (!current && target) status = "missing";
    rows.push({ component, label: COMPONENT_LABELS[component], key, current, latest: target, status });
  };

  pushRow("gradle", "gradle-wrapper.properties", project.gradleVersion);
  const loaders = new Set((project.modules ?? []).map(m => m.loader));
  const relevant = {
    loom: loaders.has("fabric"),
    fabricLoader: loaders.has("fabric"),
    fabricApi: loaders.has("fabric"),
    moddev: loaders.has("neoforge"),
    neoforge: loaders.has("neoforge"),
    forge: loaders.has("forge"),
    forgeGradle: loaders.has("forge")
  };
  for (const [component, keys] of Object.entries(VERSION_KEYS)) {
    const key = keys.find(k => k in props);
    if (!key && !relevant[component]) continue;
    pushRow(component, key ?? keys[0], key ? props[key] : undefined);
  }
  return rows;
}
