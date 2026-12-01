#!/usr/bin/env node
// Universal Minecraft Modder CLI: the same engine as the VS Code extension, for terminals, CI and AI agents.
// Usage: node scripts/umm.mjs <command> [options]   (run `node scripts/umm.mjs help`)
import path from "node:path";
import process from "node:process";
import { loadCatalog, searchCatalog } from "./lib/catalog.mjs";
import { detectProject, findProjectRoots } from "./lib/project.mjs";
import { addOptionalDependency, applyVersions, checkOptions, scaffold, slugify, SUPPORTED_LOADERS } from "./lib/scaffold.mjs";
import { COMPONENT_LABELS, fetchMinecraftVersions, planUpdates, resolveVersions } from "./lib/versions.mjs";
import { validateProject } from "./lib/validate.mjs";
import { publishCheck } from "./lib/release.mjs";

const HELP = `Universal Minecraft Modder CLI

Commands
  info [dir]                    Describe the mod project (loaders, versions, tasks)
  validate [dir]                Static health check; exit code 1 on errors
  publish-check [dir]           Release hygiene scan; exit code 1 on failures
  versions [--mc 26.3]          Latest Loom/Fabric/NeoForge/Forge/Gradle for a Minecraft version
  minecraft [--snapshots]       List Minecraft versions
  outdated [dir]                Compare pinned versions with the latest ones
  update [dir] [--only a,b]     Write latest versions into gradle.properties / wrapper
  new <mod_id> --dest <dir>     Scaffold a multi-loader project
      [--name "My Mod"] [--group com.example] [--author me] [--description "..."]
      [--license MIT] [--loaders fabric,neoforge] [--mc 26.3] [--no-ci] [--offline]
      [--spotless]
      [--publishing]
      [--dev-conveniences]
      [--version-catalog]
      [--stonecutter]
  refs [query] [--category c]   Open-source mods/tools to learn from (e.g. "refs multiblock")
      [--loader fabric|neoforge|forge] [--recommended] [--all]
  add-dependency <mod_id> [dir] [--optional] [--version "*"]

Options
  --json                        Machine-readable output (recommended for agents)
`;

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--no-")) args[a.slice(5)] = false;
    else if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) args[key] = true;
      else {
        args[key] = next;
        i++;
      }
    } else args._.push(a);
  }
  return args;
}

const out = (args, data, text) => console.log(args.json ? JSON.stringify(data, null, 2) : text());

function resolveRoot(dir) {
  const start = path.resolve(dir ?? ".");
  if (detectProject(start)) return start;
  const roots = findProjectRoots(start);
  if (roots.length) return roots[0];
  throw new Error(`No Gradle project found at or below ${start}`);
}

function table(rows) {
  const widths = rows[0].map((_, c) => Math.max(...rows.map(r => String(r[c] ?? "").length)));
  return rows.map(r => r.map((v, c) => String(v ?? "").padEnd(widths[c])).join("  ")).join("\n");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const [command = "help", ...rest] = args._;

  switch (command) {
    case "info": {
      const project = detectProject(resolveRoot(rest[0]));
      out(args, project, () => [
        `${project.modName ?? project.name} (${project.modId ?? "?"}) ${project.modVersion ?? ""}`,
        `root:       ${project.root}`,
        `minecraft:  ${project.minecraftVersion ?? "?"}   java: ${project.javaVersion ?? "?"} (required ${project.requiredJava ?? "?"})   gradle: ${project.gradleVersion ?? "?"}`,
        `modules:`,
        ...project.modules.map(m => `  ${m.label.padEnd(9)} ${m.gradlePath || "(root)"}  ${Object.entries(m.tasks).map(([k, t]) => `${k}=${t}`).join(" ")}`)
      ].join("\n"));
      return 0;
    }
    case "validate": {
      const { issues, summary, project } = validateProject(resolveRoot(rest[0]));
      out(args, { root: project?.root, summary, issues }, () => {
        const lines = issues.map(i => `${i.severity.toUpperCase().padEnd(7)} [${i.code}] ${i.message}${i.file ? `\n        ${path.relative(process.cwd(), i.file)}${i.line ? `:${i.line}` : ""}` : ""}`);
        return [...lines, `\n${summary.errors} error(s), ${summary.warnings} warning(s), ${summary.infos} info`].join("\n");
      });
      return summary.errors ? 1 : 0;
    }
    case "publish-check": {
      const result = publishCheck(resolveRoot(rest[0]));
      out(args, result, () => {
        const lines = result.issues.map(i => `${i.severity.toUpperCase().padEnd(7)} [${i.code}] ${i.message}${i.file ? `\n        ${path.relative(process.cwd(), i.file)}` : ""}`);
        return [...lines, `\n${result.summary.errors} error(s), ${result.summary.warnings} warning(s), ${result.summary.infos} info`].join("\n");
      });
      return result.summary.errors ? 1 : 0;
    }
    case "minecraft": {
      const list = await fetchMinecraftVersions({ includeSnapshots: !!args.snapshots });
      out(args, list, () => list.slice(0, 40).map(v => v.version + (v.stable ? "" : " (snapshot)")).join("\n"));
      return 0;
    }
    case "versions": {
      const mc = args.mc ?? (await fetchMinecraftVersions())[0]?.version;
      const v = await resolveVersions(mc);
      out(args, v, () => table([["component", "version"], ...Object.keys(COMPONENT_LABELS).map(k => [COMPONENT_LABELS[k], v[k] ?? `- (${v.errors[k] ?? "n/a"})`])]));
      return 0;
    }
    case "outdated":
    case "update": {
      const project = detectProject(resolveRoot(rest[0]));
      if (!project.minecraftVersion) throw new Error("minecraft_version is not set in gradle.properties");
      const latest = await resolveVersions(project.minecraftVersion);
      const rows = planUpdates(project, latest);
      if (command === "outdated") {
        out(args, rows, () => table([["component", "key", "current", "latest", "status"], ...rows.map(r => [r.label, r.key, r.current ?? "-", r.latest ?? "-", r.status])]));
        return rows.some(r => r.status === "outdated") ? 2 : 0;
      }
      const only = typeof args.only === "string" ? args.only.split(",") : rows.filter(r => r.status === "outdated").map(r => r.component);
      const changes = applyVersions(project, latest, only);
      out(args, { changes }, () => (changes.length ? changes.join("\n") : "Everything is up to date."));
      return 0;
    }
    case "new": {
      const modId = rest[0] ?? (args.name ? slugify(args.name) : undefined);
      const loaders = typeof args.loaders === "string" ? args.loaders.split(",").map(s => s.trim().toLowerCase()) : SUPPORTED_LOADERS;
      const options = {
        modId,
        modName: args.name,
        group: args.group,
        author: args.author,
        description: args.description,
        license: args.license,
        loaders,
        minecraftVersion: args.mc,
        destination: args.dest ? path.resolve(args.dest) : process.cwd(),
        includeCi: args.ci !== false,
        includeSpotless: args.spotless === true,
        includePublishing: args.publishing === true,
        includeDevConveniences: args["dev-conveniences"] === true,
        includeVersionCatalog: args["version-catalog"] === true,
        includeStonecutter: args["stonecutter"] === true
      };
      const problems = checkOptions(options);
      if (problems.length) throw new Error(problems.join("\n"));
      if (!args.offline && options.minecraftVersion) {
        const v = await resolveVersions(options.minecraftVersion);
        options.versions = Object.fromEntries(Object.entries(v).filter(([k, val]) => typeof val === "string" && k !== "minecraft" && k !== "java" && k !== "resolvedAt"));
      }
      const result = scaffold(options);
      out(args, result, () => [`Created ${result.dir} (${result.files} files)`, ...result.notes.map(n => `note: ${n}`)].join("\n"));
      return 0;
    }
    case "refs": {
      const catalog = loadCatalog();
      const results = searchCatalog(catalog, {
        query: rest.join(" "),
        category: typeof args.category === "string" ? args.category : undefined,
        loader: typeof args.loader === "string" ? args.loader : undefined,
        recommendedOnly: !!args.recommended,
        includeInactive: !!args.all,
        limit: args.json ? undefined : 25
      });
      out(args, results, () =>
        results.length
          ? results
              .map(r => {
                const study = r.studyFor?.length ? `\n    study: ${r.studyFor.join(", ")}` : "";
                return `${r.recommended ? "*" : " "} ${r.name.padEnd(30)} ${r.status.padEnd(11)} ${r.link}\n    ${r.summary}${study}`;
              })
              .join("\n")
          : `No matches. Categories: ${catalog.categories.map(c => c.id).join(", ")}`
      );
      return 0;
    }
    case "add-dependency": {
      if (args.optional === false) throw new Error("--optional is required for loader dependency wiring.");
      if (!rest[0]) throw new Error("Dependency mod id is required.");
      const dirArg = rest[1];
      const changes = addOptionalDependency(resolveRoot(dirArg), rest[0], typeof args.version === "string" ? args.version : "*");
      out(args, { changes }, () => changes.join("\n"));
      return 0;
    }
    default:
      console.log(HELP);
      return command === "help" ? 0 : 1;
  }
}

main().then(
  code => process.exit(code),
  error => {
    console.error(`umm: ${error.message}`);
    process.exit(1);
  }
);
