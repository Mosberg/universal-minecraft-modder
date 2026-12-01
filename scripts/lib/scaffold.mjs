// Creates a new mod from templates/multi-loader with ids, packages, class names and versions filled in.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VERSION_KEYS } from "./versions.mjs";
import { IGNORED_DIRS, exists, isUnobfuscated, javaForMinecraft, removeProperties, setProperties } from "./util.mjs";

/** Template bundled next to this file. Resolved lazily: bundlers (the VS Code extension) pass templateDir explicitly. */
export function defaultTemplateDir() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "templates", "multi-loader");
}
export const SUPPORTED_LOADERS = ["fabric", "neoforge"];
export const LICENSES = ["MIT", "Apache-2.0", "LGPL-3.0-only", "GPL-3.0-only", "MPL-2.0", "ARR"];

const TEMPLATE = {
  pkg: "com.example.examplemod",
  pkgPath: "com/example/examplemod",
  classPrefix: "ExampleMod",
  name: "Example Mod",
  id: "examplemod",
  author: "Example Author",
  description: "A multi-loader Minecraft mod."
};
const TEXT_EXT = new Set([".java", ".kt", ".gradle", ".kts", ".properties", ".json", ".toml", ".md", ".yml", ".yaml", ".txt", ".cfg", ".mcmeta", ""]);
const LOADER_PROPS = {
  fabric: ["loom_version", "fabric_loader_version", "fabric_api_version"],
  neoforge: ["moddev_version", "neoforge_version"]
};
const LOADER_PLUGINS = { fabric: "net.fabricmc.fabric-loom", neoforge: "net.neoforged.moddev" };

export function slugify(name) {
  let id = String(name).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  if (!/^[a-z]/.test(id)) id = `mod_${id}`;
  return id.slice(0, 64);
}

export function classPrefixFor(name) {
  const prefix = String(name).normalize("NFKD").replace(/[^A-Za-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean)
    .map(w => w[0].toUpperCase() + w.slice(1)).join("");
  return /^[A-Za-z]/.test(prefix) ? prefix : `Mod${prefix}`;
}

/** Strip characters that would break JSON/TOML expansion of gradle.properties values. */
function clean(value) {
  return String(value ?? "").replace(/["\\\r\n]/g, "").trim();
}

/**
 * Validate scaffold options. Returns a list of human-readable problems (empty when valid).
 */
export function checkOptions(o) {
  const problems = [];
  if (!/^[a-z][a-z0-9_]{1,63}$/.test(o.modId ?? "")) problems.push("Mod id must be 2-64 chars: lowercase letters, digits and _ (starting with a letter).");
  if (o.group && !/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/.test(o.group)) problems.push("Group must be a lowercase Java package like com.example.");
  if (!o.destination) problems.push("Destination folder is required.");
  const loaders = o.loaders ?? SUPPORTED_LOADERS;
  if (!loaders.length) problems.push("Select at least one loader.");
  for (const l of loaders) if (!SUPPORTED_LOADERS.includes(l)) problems.push(`Loader "${l}" is not available in the template (supported: ${SUPPORTED_LOADERS.join(", ")}).`);
  return problems;
}

/**
 * Scaffold a project.
 * @param {{ modId:string, modName?:string, group?:string, author?:string, description?:string, license?:string,
 *   loaders?:string[], minecraftVersion?:string, versions?:Record<string,string>, destination:string,
 *   includeCi?:boolean, templateDir?:string }} o
 * @returns {{ dir:string, files:number, notes:string[] }}
 */
export function scaffold(o) {
  const problems = checkOptions(o);
  if (problems.length) throw new Error(problems.join("\n"));

  const templateDir = o.templateDir ?? defaultTemplateDir();
  const loaders = o.loaders ?? SUPPORTED_LOADERS;
  const modName = clean(o.modName) || o.modId;
  const pkg = `${o.group || "com.example"}.${o.modId}`;
  const replacements = [
    [TEMPLATE.pkg, pkg],
    [TEMPLATE.pkgPath, pkg.split(".").join("/")],
    [TEMPLATE.classPrefix, classPrefixFor(modName)],
    [TEMPLATE.name, modName],
    [TEMPLATE.author, clean(o.author) || "Unknown"],
    [TEMPLATE.description, clean(o.description) || `${modName}, a Minecraft mod.`],
    [TEMPLATE.id, o.modId]
  ];
  const rewrite = text => replacements.reduce((acc, [from, to]) => acc.split(from).join(to), text);
  const rewritePath = rel => rewrite(rel.split(path.sep).join("/")).split("/").join(path.sep);

  const target = path.join(o.destination, o.modId);
  if (exists(target) && fs.readdirSync(target).length) throw new Error(`${target} already exists and is not empty.`);

  const skip = new Set(SUPPORTED_LOADERS.filter(l => !loaders.includes(l)));
  if (o.includeCi === false) skip.add(".github");
  let files = 0;
  const copy = (srcDir, rel) => {
    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
      const relPath = rel ? path.join(rel, entry.name) : entry.name;
      if (!rel && skip.has(entry.name)) continue;
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name) && entry.name !== ".vscode") continue;
        copy(path.join(srcDir, entry.name), relPath);
        continue;
      }
      const dest = path.join(target, rewritePath(relPath));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const src = path.join(srcDir, entry.name);
      const ext = path.extname(entry.name);
      if (TEXT_EXT.has(ext) && !entry.name.endsWith(".jar") && entry.name !== "gradlew.bat" && entry.name !== "gradlew") {
        fs.writeFileSync(dest, rewrite(fs.readFileSync(src, "utf8")));
      } else {
        fs.copyFileSync(src, dest);
      }
      files++;
    }
  };
  copy(templateDir, "");
  try {
    fs.chmodSync(path.join(target, "gradlew"), 0o755);
  } catch {
    /* Windows */
  }

  const notes = [];
  const mc = o.minecraftVersion;

  // gradle.properties
  const propsFile = path.join(target, "gradle.properties");
  let props = fs.readFileSync(propsFile, "utf8");
  const templateMc = /^minecraft_version=(.*)$/m.exec(props)?.[1]?.trim();
  if (mc && mc !== templateMc && !Object.keys(o.versions ?? {}).length) {
    notes.push(`Dependency versions are the template defaults for ${templateMc}. Run "umm update" (or Mod Studio > Versions) to resolve versions for ${mc}.`);
  }
  const updates = {
    mod_id: o.modId,
    mod_name: modName,
    mod_group: pkg,
    mod_author: clean(o.author) || "Unknown",
    mod_description: clean(o.description) || `${modName}, a Minecraft mod.`,
    mod_license: o.license || "MIT"
  };
  if (mc) {
    updates.minecraft_version = mc;
    updates.java_version = String(javaForMinecraft(mc));
  }
  for (const [component, value] of Object.entries(o.versions ?? {})) {
    const key = VERSION_KEYS[component]?.[0];
    if (key && value && new RegExp(`^${key}=`, "m").test(props)) updates[key] = value;
  }
  props = setProperties(props, updates);
  for (const loader of skip) if (LOADER_PROPS[loader]) props = removeProperties(props, LOADER_PROPS[loader]);
  fs.writeFileSync(propsFile, props.replace(/\n# (Fabric|NeoForge) - [^\n]*\n(?=\n|$)/g, "\n"));

  // settings.gradle: includes and plugin declarations
  const settingsFile = path.join(target, "settings.gradle");
  let settings = fs.readFileSync(settingsFile, "utf8");
  settings = settings.replace(/include\([^)]*\)/, `include(${["common", ...loaders].map(m => `"${m}"`).join(", ")})`);
  for (const loader of skip) {
    if (LOADER_PLUGINS[loader]) settings = settings.split("\n").filter(l => !l.includes(`"${LOADER_PLUGINS[loader]}"`)).join("\n");
  }

  // Pre-26.1 Minecraft is obfuscated: Fabric needs the remapping Loom plugin + Mojang mappings.
  if (mc && !isUnobfuscated(mc) && loaders.includes("fabric")) {
    settings = settings.replace('"net.fabricmc.fabric-loom"', '"net.fabricmc.fabric-loom-remap"');
    const fabricBuild = path.join(target, "fabric", "build.gradle");
    let text = fs.readFileSync(fabricBuild, "utf8");
    text = text
      .replace('id "net.fabricmc.fabric-loom"', 'id "net.fabricmc.fabric-loom-remap"')
      .replace(/(minecraft "com\.mojang:minecraft:\$\{minecraft_version\}"\n)/, '$1    mappings loom.officialMojangMappings()\n')
      .replace('implementation "net.fabricmc:fabric-loader', 'modImplementation "net.fabricmc:fabric-loader')
      .replace('implementation "net.fabricmc.fabric-api', 'modImplementation "net.fabricmc.fabric-api')
      .replace(/^\/\/ Minecraft 26\.1\+.*\n\/\/.*\n/m, "// Minecraft before 26.1 is obfuscated: remapping Loom + Mojang mappings.\n");
    fs.writeFileSync(fabricBuild, text);
    notes.push("Minecraft < 26.1: Fabric uses net.fabricmc.fabric-loom-remap with Mojang mappings.");
  }
  if (mc && !isUnobfuscated(mc) && loaders.includes("neoforge")) {
    const parts = mc.split(".").map(Number);
    if (parts[1] < 21 || (parts[1] === 21 && (parts[2] ?? 0) < 4)) {
      const neoBuild = path.join(target, "neoforge", "build.gradle");
      fs.writeFileSync(neoBuild, fs.readFileSync(neoBuild, "utf8").replace("clientData()", "data()"));
      notes.push("Minecraft < 1.21.4: NeoForge data run uses data() instead of clientData().");
    }
    notes.push("Check NeoForgePlatformHelper.isDevelopmentEnvironment(): older NeoForge uses FMLEnvironment.production.");
  }
  fs.writeFileSync(settingsFile, settings);

  // Gradle wrapper version
  if (o.versions?.gradle) {
    const wrapperProps = path.join(target, "gradle", "wrapper", "gradle-wrapper.properties");
    if (exists(wrapperProps)) {
      fs.writeFileSync(wrapperProps, fs.readFileSync(wrapperProps, "utf8").replace(/gradle-[\w.\-]+?-(bin|all)\.zip/, `gradle-${o.versions.gradle}-$1.zip`));
    }
  }

  // README: drop commands for loaders that were not generated
  const readme = path.join(target, "README.md");
  if (exists(readme)) {
    let text = fs.readFileSync(readme, "utf8");
    for (const loader of skip) text = text.split("\n").filter(l => !l.includes(`:${loader}:`) && !l.startsWith(`| \`${loader}\``)).join("\n");
    text = text.replace(/\(Fabric \+ NeoForge\)/, `(${loaders.map(l => (l === "neoforge" ? "NeoForge" : "Fabric")).join(" + ")})`);
    fs.writeFileSync(readme, text);
  }

  // LICENSE: only the MIT text ships with the template
  const license = path.join(target, "LICENSE");
  if ((o.license || "MIT") === "MIT") {
    fs.writeFileSync(license, fs.readFileSync(license, "utf8").replace(/Copyright \(c\) .*/, `Copyright (c) ${new Date().getFullYear()} ${clean(o.author) || "Unknown"}`));
  } else {
    fs.rmSync(license, { force: true });
    notes.push(`Add the ${o.license} license text as LICENSE.`);
  }

  return { dir: target, files, notes };
}

/**
 * Write resolved versions into an existing project's gradle.properties and wrapper.
 * @returns {string[]} human-readable list of changes
 */
export function applyVersions(project, versions, components) {
  const changes = [];
  const wanted = new Set(components ?? Object.keys(versions));
  if (project.propertiesFile) {
    const updates = {};
    for (const [component, keys] of Object.entries(VERSION_KEYS)) {
      if (!wanted.has(component) || !versions[component]) continue;
      const key = keys.find(k => k in project.properties);
      if (key && project.properties[key] !== versions[component]) {
        updates[key] = versions[component];
        changes.push(`${key}: ${project.properties[key]} -> ${versions[component]}`);
      }
    }
    if (Object.keys(updates).length) {
      fs.writeFileSync(project.propertiesFile, setProperties(fs.readFileSync(project.propertiesFile, "utf8"), updates));
    }
  }
  if (wanted.has("gradle") && versions.gradle && project.gradleVersion && project.gradleVersion !== versions.gradle) {
    const file = path.join(project.root, "gradle", "wrapper", "gradle-wrapper.properties");
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/gradle-[\w.\-]+?-(bin|all)\.zip/, `gradle-${versions.gradle}-$1.zip`));
    changes.push(`gradle wrapper: ${project.gradleVersion} -> ${versions.gradle}`);
  }
  return changes;
}
