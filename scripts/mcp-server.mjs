#!/usr/bin/env node
// Minimal dependency-free MCP server (stdio, newline-delimited JSON-RPC) exposing the
// Universal Minecraft Modder engine to Claude Code, GitHub Copilot and other MCP clients.
import path from "node:path";
import process from "node:process";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { loadCatalog, searchCatalog } from "./lib/catalog.mjs";
import { findCrashReports, findLatestLogs, summarizeCrash, tail } from "./lib/logs.mjs";
import { detectProject, findProjectRoots } from "./lib/project.mjs";
import { addOptionalDependency, applyVersions, checkOptions, scaffold, SUPPORTED_LOADERS } from "./lib/scaffold.mjs";
import { validateProject } from "./lib/validate.mjs";
import { publishCheck } from "./lib/release.mjs";
import { fetchMinecraftVersions, planUpdates, resolveVersions } from "./lib/versions.mjs";

const SERVER = { name: "universal-minecraft-modder", version: "0.2.0" };
const PROTOCOL = "2025-06-18";

const pathArg = { type: "string", description: "Project directory (defaults to the server's working directory). Subfolders are searched for a Gradle root." };

export const TOOLS = [
  {
    name: "umm_project_info",
    description: "Describe a Minecraft mod project: loaders, modules, Gradle task paths, mod id, Minecraft/Java/Gradle versions.",
    inputSchema: { type: "object", properties: { path: pathArg } },
    annotations: { readOnlyHint: true }
  },
  {
    name: "umm_validate",
    description: "Static health check of a mod project (descriptors, entrypoints, mixin configs, mod id consistency, Java/Gradle requirements, 26.x Loom rules, leaked secrets). Run after editing build files or descriptors.",
    inputSchema: { type: "object", properties: { path: pathArg } },
    annotations: { readOnlyHint: true }
  },
  {
    name: "umm_publish_check",
    description: "Release hygiene scanner: rejects tracked game artifacts, credential leaks and built jars containing vanilla classes or unresolved placeholders.",
    inputSchema: { type: "object", properties: { path: pathArg } },
    annotations: { readOnlyHint: true }
  },
  {
    name: "umm_minecraft_versions",
    description: "List Minecraft versions (newest first).",
    inputSchema: { type: "object", properties: { include_snapshots: { type: "boolean" } } },
    annotations: { readOnlyHint: true, openWorldHint: true }
  },
  {
    name: "umm_versions",
    description: "Resolve the newest Gradle, Fabric Loom/Loader/API, NeoForge + ModDevGradle and Forge versions for a Minecraft version from the official endpoints. Use this instead of guessing version numbers.",
    inputSchema: { type: "object", properties: { minecraft_version: { type: "string", description: "e.g. 26.3 or 1.21.1" } }, required: ["minecraft_version"] },
    annotations: { readOnlyHint: true, openWorldHint: true }
  },
  {
    name: "umm_outdated",
    description: "Compare the project's pinned toolchain versions with the latest ones for its Minecraft version.",
    inputSchema: { type: "object", properties: { path: pathArg } },
    annotations: { readOnlyHint: true, openWorldHint: true }
  },
  {
    name: "umm_update_versions",
    description: "Write the latest versions into gradle.properties and the Gradle wrapper. Defaults to every outdated component.",
    inputSchema: {
      type: "object",
      properties: {
        path: pathArg,
        components: { type: "array", items: { type: "string", enum: ["gradle", "loom", "fabricLoader", "fabricApi", "moddev", "neoforge", "forge", "forgeGradle"] } }
      }
    },
    annotations: { destructiveHint: false, openWorldHint: true }
  },
  {
    name: "umm_new_project",
    description: "Scaffold a buildable multi-loader (Fabric + NeoForge) mod with a common module, ServiceLoader platform bridge, Gradle wrapper, CI and live-resolved versions.",
    inputSchema: {
      type: "object",
      properties: {
        mod_id: { type: "string", description: "^[a-z][a-z0-9_]{1,63}$" },
        destination: { type: "string", description: "Parent folder; the project is created in <destination>/<mod_id>" },
        name: { type: "string" },
        group: { type: "string", description: "Base Java package, e.g. com.example" },
        author: { type: "string" },
        description: { type: "string" },
        license: { type: "string" },
        include_spotless: { type: "boolean" },
        include_publishing: { type: "boolean" },
        include_dev_conveniences: { type: "boolean" },
        include_version_catalog: { type: "boolean" },
        include_stonecutter: { type: "boolean" },
        loaders: { type: "array", items: { type: "string", enum: SUPPORTED_LOADERS } },
        minecraft_version: { type: "string" },
        include_ci: { type: "boolean" }
      },
      required: ["mod_id", "destination"]
    }
  },
  {
    name: "umm_references",
    description: "Search a verified catalog of open-source Minecraft mods, loaders and tools to learn implementation patterns from (e.g. 'multiblock', 'networking', 'worldgen', 'kinetic', 'multi-loader'). Returns repo links, license, loaders, status and what each repo is worth studying for. Check the license before reusing code.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Keywords; empty lists everything in the filters" },
        category: { type: "string", enum: ["frameworks", "build", "templates", "testing", "performance", "technology", "magic", "worldgen", "adventure", "qol", "creatures", "servers", "assets", "collections"] },
        loader: { type: "string", enum: ["fabric", "neoforge", "forge", "quilt"] },
        recommended_only: { type: "boolean" },
        include_inactive: { type: "boolean", description: "Include archived/superseded entries" },
        limit: { type: "number" }
      }
    },
    annotations: { readOnlyHint: true }
  },
  {
    name: "umm_logs",
    description: "Read the newest dev-run latest.log tail and summarize the newest crash report (description, suspected mods, exception). Use after a client/server run fails.",
    inputSchema: { type: "object", properties: { path: pathArg, lines: { type: "number", description: "Log lines to return (default 150)" } } },
    annotations: { readOnlyHint: true }
  },
  {
    name: "umm_add_dependency",
    description: "Add an optional mod dependency to Fabric and NeoForge descriptors.",
    inputSchema: {
      type: "object",
      properties: {
        path: pathArg,
        mod_id: { type: "string", description: "Optional dependency mod id" },
        version: { type: "string", description: "Fabric/NeoForge version range; defaults to *" }
      },
      required: ["mod_id"]
    },
    annotations: { destructiveHint: false }
  }
];

function root(p) {
  const start = path.resolve(p ?? process.cwd());
  if (detectProject(start)) return start;
  const found = findProjectRoots(start)[0];
  if (!found) throw new Error(`No Gradle project at or below ${start}`);
  return found;
}

async function callTool(name, a = {}) {
  switch (name) {
    case "umm_project_info":
      return detectProject(root(a.path));
    case "umm_validate": {
      const { issues, summary, project } = validateProject(root(a.path));
      return { root: project?.root, summary, issues };
    }
    case "umm_publish_check":
      return publishCheck(root(a.path));
    case "umm_minecraft_versions":
      return (await fetchMinecraftVersions({ includeSnapshots: !!a.include_snapshots })).slice(0, 60);
    case "umm_versions":
      return resolveVersions(a.minecraft_version);
    case "umm_outdated": {
      const project = detectProject(root(a.path));
      if (!project.minecraftVersion) throw new Error("minecraft_version is not set in gradle.properties");
      return planUpdates(project, await resolveVersions(project.minecraftVersion));
    }
    case "umm_update_versions": {
      const project = detectProject(root(a.path));
      const latest = await resolveVersions(project.minecraftVersion);
      const components = a.components ?? planUpdates(project, latest).filter(r => r.status === "outdated").map(r => r.component);
      return { changes: applyVersions(project, latest, components) };
    }
    case "umm_new_project": {
      const options = {
        modId: a.mod_id,
        destination: a.destination ? path.resolve(a.destination) : undefined,
        modName: a.name,
        group: a.group,
        author: a.author,
        description: a.description,
        license: a.license,
        includeSpotless: !!a.include_spotless,
        includePublishing: !!a.include_publishing,
        includeDevConveniences: !!a.include_dev_conveniences,
        includeVersionCatalog: !!a.include_version_catalog,
        includeStonecutter: !!a.include_stonecutter,
        loaders: a.loaders,
        minecraftVersion: a.minecraft_version,
        includeCi: a.include_ci
      };
      const problems = checkOptions(options);
      if (problems.length) throw new Error(problems.join("\n"));
      if (options.minecraftVersion) {
        const v = await resolveVersions(options.minecraftVersion);
        options.versions = Object.fromEntries(Object.entries(v).filter(([k, val]) => typeof val === "string" && !["minecraft", "java", "resolvedAt"].includes(k)));
      }
      return scaffold(options);
    }
    case "umm_references":
      return searchCatalog(loadCatalog(), {
        query: a.query,
        category: a.category,
        loader: a.loader,
        recommendedOnly: !!a.recommended_only,
        includeInactive: !!a.include_inactive,
        limit: a.limit ?? 15
      }).map(({ score, meta, ...entry }) => ({ ...entry, license: meta?.license, stars: meta?.stars, lastPush: meta?.lastPush }));
    case "umm_logs": {
      const project = detectProject(root(a.path));
      const log = findLatestLogs(project)[0];
      const crash = findCrashReports(project)[0];
      return {
        latestLog: log ? { file: log.file, modified: new Date(log.mtime).toISOString(), tail: tail(log.file, a.lines ?? 150) } : null,
        crash: crash ? { ...summarizeCrash(crash.file), modified: new Date(crash.mtime).toISOString() } : null
      };
    }
    case "umm_add_dependency":
      return { changes: addOptionalDependency(root(a.path), a.mod_id, a.version ?? "*") };
    default:
      throw Object.assign(new Error(`Unknown tool ${name}`), { code: -32602 });
  }
}

function send(message) {
  process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");
}

async function handle(msg) {
  const { id, method, params } = msg;
  if (id === undefined) return; // notifications (initialized, cancelled, ...)
  try {
    switch (method) {
      case "initialize":
        return send({ id, result: { protocolVersion: params?.protocolVersion ?? PROTOCOL, capabilities: { tools: {} }, serverInfo: SERVER, instructions: "Tools for Minecraft Java mod projects (Fabric, NeoForge, Forge). Prefer umm_versions over guessing versions, run umm_validate after editing build files or mod descriptors, and use umm_references to find open-source mods that already implement a pattern (check their license before reusing code)." } });
      case "ping":
        return send({ id, result: {} });
      case "tools/list":
        return send({ id, result: { tools: TOOLS } });
      case "tools/call":
        try {
          const data = await callTool(params?.name, params?.arguments);
          return send({ id, result: { content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: Array.isArray(data) ? { items: data } : data } });
        } catch (error) {
          if (error.code === -32602) throw error;
          return send({ id, result: { content: [{ type: "text", text: `Error: ${error.message}` }], isError: true } });
        }
      default:
        return send({ id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (error) {
    send({ id, error: { code: error.code ?? -32603, message: error.message } });
  }
}

// Start the stdio loop only when executed directly; importing this module (docs generator) just exposes TOOLS.
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  readline.createInterface({ input: process.stdin }).on("line", line => {
    if (!line.trim()) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return send({ id: null, error: { code: -32700, message: "Parse error" } });
    }
    for (const m of Array.isArray(msg) ? msg : [msg]) handle(m);
  });
}
