// Detects Minecraft mod projects (single-loader or multi-loader Gradle builds) without running Gradle.
import fs from "node:fs";
import path from "node:path";
import { IGNORED_DIRS, exists, expand, javaForMinecraft, parseProperties, parseVersionCatalog, readJson, readText } from "./util.mjs";

export const LOADER_LABELS = { fabric: "Fabric", neoforge: "NeoForge", forge: "Forge", quilt: "Quilt", common: "Common" };

const BUILD_FILES = ["build.gradle", "build.gradle.kts"];
const SETTINGS_FILES = ["settings.gradle", "settings.gradle.kts"];

function firstExisting(dir, names) {
  for (const name of names) {
    const p = path.join(dir, name);
    if (exists(p)) return p;
  }
  return undefined;
}

/** Find Gradle roots (directories with a settings script or a wrapper) below `dir`. */
export function findProjectRoots(dir, maxDepth = 3) {
  const roots = [];
  const visit = (current, depth) => {
    if (firstExisting(current, SETTINGS_FILES) || (firstExisting(current, BUILD_FILES) && exists(path.join(current, "gradlew")))) {
      roots.push(current);
      return; // nested builds belong to this root
    }
    if (depth >= maxDepth) return;
    let entries = [];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory() && !IGNORED_DIRS.has(entry.name) && !entry.name.startsWith(".")) {
        visit(path.join(current, entry.name), depth + 1);
      }
    }
  };
  visit(dir, 0);
  return roots;
}

/** Subprojects listed by include(...) in a settings script. */
export function parseIncludes(settingsText) {
  const names = new Set();
  for (const match of (settingsText ?? "").matchAll(/^\s*include\s*\(?([^)\n]+)\)?/gm)) {
    for (const quoted of match[1].matchAll(/["']:?([^"']+)["']/g)) names.add(quoted[1].replace(/:/g, "/"));
  }
  return [...names];
}

function detectLoader(dir, buildText) {
  const res = path.join(dir, "src", "main", "resources");
  const text = buildText ?? "";
  if (exists(path.join(res, "fabric.mod.json")) || /fabric-loom|net\.fabricmc/.test(text)) return "fabric";
  if (exists(path.join(res, "quilt.mod.json")) || /org\.quiltmc\.loom/.test(text)) return "quilt";
  if (exists(path.join(res, "META-INF", "neoforge.mods.toml")) || /net\.neoforged/.test(text)) return "neoforge";
  if (exists(path.join(res, "META-INF", "mods.toml")) || /net\.minecraftforge\.gradle|minecraftforge/.test(text)) return "forge";
  if (/common|shared|core/i.test(path.basename(dir))) return "common";
  return undefined;
}

/** Gradle task names for the usual dev actions of a loader module. */
export function loaderTasks(loader, buildText = "") {
  switch (loader) {
    case "fabric":
    case "quilt":
      return {
        client: "runClient",
        server: "runServer",
        data: "runDatagen",
        gametest: /configureTests|runGametest|gametest/i.test(buildText) ? "runGametest" : "test"
      };
    case "neoforge":
    case "forge":
      return {
        client: "runClient",
        server: "runServer",
        data: /\bclientData\s*\{/.test(buildText) ? "runClientData" : "runData",
        gametest: "runGameTestServer"
      };
    default:
      return { gametest: "test" };
  }
}

function descriptorInfo(dir, loader, props) {
  const res = path.join(dir, "src", "main", "resources");
  if (loader === "fabric" || loader === "quilt") {
    const file = path.join(res, loader === "quilt" ? "quilt.mod.json" : "fabric.mod.json");
    const data = readJson(file);
    if (!data) return { file: exists(file) ? file : undefined };
    const meta = loader === "quilt" ? data.quilt_loader ?? {} : data;
    return {
      file,
      modId: expand(meta.id, props),
      modName: expand(meta.name ?? meta.metadata?.name, props),
      modVersion: expand(meta.version, props)
    };
  }
  if (loader === "neoforge" || loader === "forge") {
    const file = path.join(res, "META-INF", loader === "neoforge" ? "neoforge.mods.toml" : "mods.toml");
    const text = readText(file);
    if (text === undefined) return {};
    const field = name => expand(new RegExp(`^\\s*${name}\\s*=\\s*["']([^"']*)["']`, "m").exec(text)?.[1], props);
    return { file, modId: field("modId"), modName: field("displayName"), modVersion: field("version") };
  }
  return {};
}

function javaFromBuild(text) {
  const match = /JavaLanguageVersion\.of\(\s*(\d+)\s*\)|JavaVersion\.VERSION_(\d+)|options\.release\s*=\s*(\d+)/.exec(text ?? "");
  return match ? match[1] ?? match[2] ?? match[3] : undefined;
}

/**
 * Inspect a Gradle root and describe the mod project.
 * Returns undefined when the folder is not a Gradle build.
 */
export function detectProject(root) {
  const settingsFile = firstExisting(root, SETTINGS_FILES);
  const buildFile = firstExisting(root, BUILD_FILES);
  if (!settingsFile && !buildFile) return undefined;

  const propsFile = path.join(root, "gradle.properties");
  const { values: propertyValues, lines: propertyLines } = parseProperties(readText(propsFile));
  const catalog = parseVersionCatalog(root);
  const catalogAliases = {
    loom_version: catalog.values.loom,
    fabric_loader_version: catalog.values.fabric_loader,
    fabric_api_version: catalog.values.fabric_api,
    moddev_version: catalog.values.moddev,
    neoforge_version: catalog.values.neoforge,
    forge_version: catalog.values.forge,
    forgegradle_version: catalog.values.forgegradle
  };
  const properties = { ...propertyValues, ...Object.fromEntries(Object.entries(catalogAliases).filter(([, value]) => value)) };
  const settingsText = settingsFile ? readText(settingsFile) : "";
  const rootBuildText = buildFile ? readText(buildFile) : "";
  const includes = parseIncludes(settingsText);

  const candidates = [{ dir: root, gradlePath: "" }];
  for (const name of includes) candidates.push({ dir: path.join(root, name), gradlePath: `:${name.replace(/\//g, ":")}` });

  const modules = [];
  for (const candidate of candidates) {
    const moduleBuild = firstExisting(candidate.dir, BUILD_FILES);
    if (!moduleBuild && candidate.gradlePath) continue;
    const buildText = moduleBuild ? readText(moduleBuild) : "";
    // The root of a multi-project build is only a loader module if it has its own sources.
    if (!candidate.gradlePath && includes.length && !exists(path.join(root, "src", "main"))) continue;
    const loader = detectLoader(candidate.dir, buildText);
    if (!loader) continue;
    const descriptor = descriptorInfo(candidate.dir, loader, { ...properties, version: properties.mod_version ?? properties.version });
    modules.push({
      loader,
      label: LOADER_LABELS[loader],
      dir: candidate.dir,
      gradlePath: candidate.gradlePath,
      buildFile: moduleBuild,
      descriptor: descriptor.file,
      modId: descriptor.modId,
      tasks: loaderTasks(loader, buildText)
    });
  }

  const wrapperProps = parseProperties(readText(path.join(root, "gradle", "wrapper", "gradle-wrapper.properties"))).values;
  const gradleVersion = /gradle-([\w.\-]+?)-(?:bin|all)\.zip/.exec(wrapperProps.distributionUrl ?? "")?.[1];
  const minecraftVersion = properties.minecraft_version ?? properties.mc_version ?? properties.minecraftVersion;
  const firstDescriptor = modules.map(m => descriptorInfo(m.dir, m.loader, properties)).find(d => d.modId) ?? {};
  const modId = properties.mod_id ?? properties.modid ?? properties.modId ?? firstDescriptor.modId;

  return {
    root,
    name: path.basename(root),
    settingsFile,
    buildFile,
    propertiesFile: exists(propsFile) ? propsFile : undefined,
    properties,
    isStonecutter: exists(path.join(root, ".stonecutter", "settings.json")) || exists(path.join(root, "stonecutter.gradle.kts")),
    catalogFile: catalog.file,
    catalog: catalog.values,
    propertyLines,
    modules,
    loaders: [...new Set(modules.map(m => m.loader).filter(l => l !== "common"))],
    multiLoader: modules.filter(m => m.loader !== "common").length > 1,
    isMinecraft: modules.some(m => m.loader !== "common") || !!minecraftVersion,
    minecraftVersion,
    javaVersion: properties.java_version ?? javaFromBuild(rootBuildText) ?? modules.map(m => javaFromBuild(readText(m.buildFile ?? ""))).find(Boolean),
    requiredJava: javaForMinecraft(minecraftVersion),
    modId,
    modName: properties.mod_name ?? firstDescriptor.modName,
    modVersion: properties.mod_version ?? properties.version ?? firstDescriptor.modVersion,
    gradleVersion,
    wrapper: {
      unix: exists(path.join(root, "gradlew")) ? path.join(root, "gradlew") : undefined,
      windows: exists(path.join(root, "gradlew.bat")) ? path.join(root, "gradlew.bat") : undefined
    }
  };
}

/** Fully qualified Gradle task for a module (":fabric:runClient" or "runClient"). */
export function taskPath(module, task) {
  return module?.gradlePath ? `${module.gradlePath}:${task}` : task;
}
