// Static health checks for Minecraft mod projects. Fast (no Gradle), so it can run on every save.
import path from "node:path";
import { detectProject } from "./project.mjs";
import { compareVersions, exists, expand, isUnobfuscated, lineOf, readJson, readText, walk } from "./util.mjs";

const MOD_ID = /^[a-z][a-z0-9_]{1,63}$/;
const SECRET_PATTERNS = [
  { name: "GitHub token", re: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/ },
  { name: "Modrinth token", re: /\bmrp_[A-Za-z0-9]{30,}\b/ },
  { name: "AWS access key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "private key", re: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ }
];
const SECRET_KEYS = /(token|api[_-]?key|secret|password|passwd)\s*[=:]\s*\S+/i;

/**
 * @typedef {{severity:"error"|"warning"|"info", code:string, message:string, file?:string, line?:number, fix?:string}} Issue
 */

function sourceFileFor(project, className) {
  const rel = className.replace(/\$.*/, "").split(".").join(path.sep) + ".java";
  const relKt = rel.replace(/\.java$/, ".kt");
  const dirs = project.modules.map(m => m.dir);
  for (const dir of dirs) {
    for (const lang of ["java", "kotlin"]) {
      const candidate = path.join(dir, "src", "main", lang, lang === "java" ? rel : relKt);
      if (exists(candidate)) return candidate;
      const client = path.join(dir, "src", "client", lang, lang === "java" ? rel : relKt);
      if (exists(client)) return client;
    }
  }
  return undefined;
}

function resourceExists(project, module, relPath) {
  const roots = [module.dir, ...project.modules.filter(m => m.loader === "common").map(m => m.dir)];
  return roots.some(dir =>
    ["main", "client", "generated"].some(set => exists(path.join(dir, "src", set, "resources", relPath)))
  );
}

function checkMixinConfig(project, module, configName, from, issues) {
  if (!resourceExists(project, module, configName)) {
    issues.push({ severity: "error", code: "mixin-config-missing", message: `Mixin config "${configName}" is referenced but not found in resources.`, file: from.file, line: lineOf(from.text, configName) });
    return;
  }
  const file = [module.dir, ...project.modules.map(m => m.dir)]
    .map(dir => path.join(dir, "src", "main", "resources", configName))
    .find(exists);
  if (!file) return;
  const config = readJson(file);
  if (!config) {
    issues.push({ severity: "error", code: "mixin-config-invalid", message: `${configName} is not valid JSON.`, file });
    return;
  }
  if (!config.package) {
    issues.push({ severity: "error", code: "mixin-package", message: `${configName} has no "package".`, file });
    return;
  }
  for (const side of ["mixins", "client", "server"]) {
    for (const name of config[side] ?? []) {
      const cls = `${config.package}.${name}`;
      const source = sourceFileFor(project, cls);
      if (!source) {
        issues.push({ severity: "error", code: "mixin-class-missing", message: `Mixin class ${cls} (${side}) not found.`, file, line: lineOf(readText(file), `"${name}"`) });
      } else {
        const sourceText = readText(source) ?? "";
        for (const match of sourceText.matchAll(/@At\s*\(\s*["']([^"']+)["']/g)) {
          const target = match[1];
          if (!["HEAD", "TAIL", "RETURN", "INVOKE", "INVOKE_ASSIGN", "NEW", "FIELD", "CONSTANT"].includes(target.toUpperCase())) {
            issues.push({
              severity: "warning",
              code: "mixin-target-at",
              message: `Unknown @At target "${target}" in ${cls}; verify it for the pinned Minecraft sources.`,
              file: source,
              line: lineOf(sourceText, match[0])
            });
          }
        }
      }
    }
  }
  if (!config.compatibilityLevel) {
    issues.push({ severity: "info", code: "mixin-compat", message: `${configName} has no compatibilityLevel (e.g. "JAVA_21" / "JAVA_25").`, file });
  }
}

function checkFabric(project, module, props, issues) {
  const file = module.descriptor;
  if (!file) {
    issues.push({ severity: "error", code: "fabric-descriptor", message: "fabric.mod.json is missing.", file: module.buildFile });
    return;
  }
  const text = readText(file);
  const data = readJson(file);
  if (!data) {
    issues.push({ severity: "error", code: "fabric-json", message: "fabric.mod.json is not valid JSON.", file });
    return;
  }
  const id = expand(data.id, props);
  if (!id) issues.push({ severity: "error", code: "fabric-id", message: 'fabric.mod.json has no "id".', file });
  else if (!/\$\{/.test(id) && !/^[a-z][a-z0-9_-]{1,63}$/.test(id)) {
    issues.push({ severity: "error", code: "mod-id-format", message: `Mod id "${id}" must be 2-64 chars of a-z, 0-9, _ or -, starting with a letter.`, file, line: lineOf(text, '"id"') });
  }
  for (const [kind, entries] of Object.entries(data.entrypoints ?? {})) {
    for (const entry of entries ?? []) {
      const value = typeof entry === "string" ? entry : entry?.value;
      if (!value) continue;
      const cls = expand(value, props).split("::")[0];
      if (!sourceFileFor(project, cls)) {
        issues.push({ severity: "error", code: "entrypoint-missing", message: `Entrypoint "${kind}" class ${cls} was not found in any source set.`, file, line: lineOf(text, value) });
      }
    }
  }
  for (const mixin of data.mixins ?? []) {
    const name = typeof mixin === "string" ? mixin : mixin?.config;
    if (name) checkMixinConfig(project, module, expand(name, props), { file, text }, issues);
  }
  const widener = data.accessWidener ?? data.classTweaker;
  if (widener && !resourceExists(project, module, expand(widener, props))) {
    issues.push({ severity: "error", code: "access-widener-missing", message: `Access widener "${widener}" not found in resources.`, file, line: lineOf(text, widener) });
  }

  // Blank out comments (keeping line numbers) so explanations in comments are not flagged.
  const build = (readText(module.buildFile ?? "") ?? "")
    .replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:"'])\/\/.*$/gm, "$1");
  if (project.minecraftVersion && isUnobfuscated(project.minecraftVersion)) {
    if (/yarnMappings\s*\(/.test(build) || /fabricmc:yarn/.test(build) || /loom\.officialMojangMappings/.test(build) && /yarn/i.test(build)) {
      issues.push({
        severity: "warning",
        code: "fabric-yarn-migration",
        message: "Yarn-era Fabric mappings are not appropriate for unobfuscated Minecraft 26.1+; migrate to Mojang names.",
        file: module.buildFile,
        fix: "Remove Yarn mappings and update targets, mixins and imports to unobfuscated Mojang names."
      });
    }
    if (/^\s*mappings\b/m.test(build)) {
      issues.push({ severity: "error", code: "fabric-mappings-26", message: `Minecraft ${project.minecraftVersion} is unobfuscated: remove the mappings dependency (Loom fails to find official mappings).`, file: module.buildFile, line: lineOf(build, /^\s*mappings\b/m), fix: "Delete the `mappings ...` line." });
    }
    if (/\bmod(Implementation|CompileOnly|Api|RuntimeOnly)\b/.test(build)) {
      issues.push({ severity: "warning", code: "fabric-mod-configs-26", message: "modImplementation/modCompileOnly are for remapping Loom. Use implementation/compileOnly on 26.1+.", file: module.buildFile, line: lineOf(build, /\bmod(Implementation|CompileOnly|Api|RuntimeOnly)\b/) });
    }
    if (/id\s*\(?\s*["']fabric-loom["']/.test(build)) {
      issues.push({ severity: "warning", code: "fabric-loom-id", message: 'Plugin id "fabric-loom" is the legacy remapping id. Use "net.fabricmc.fabric-loom" for 26.1+.', file: module.buildFile, line: lineOf(build, /["']fabric-loom["']/) });
    }
  }
}

function checkForgeLike(project, module, props, issues) {
  const descriptorName = module.loader === "neoforge" ? "neoforge.mods.toml" : "mods.toml";
  const file = module.descriptor;
  if (!file) {
    issues.push({ severity: "error", code: "toml-descriptor", message: `META-INF/${descriptorName} is missing.`, file: module.buildFile });
    return;
  }
  const text = readText(file) ?? "";
  if (!/^\s*modLoader\s*=/m.test(text)) issues.push({ severity: "error", code: "toml-modloader", message: `${descriptorName} has no modLoader.`, file });
  if (!/^\s*license\s*=/m.test(text)) issues.push({ severity: "error", code: "toml-license", message: `${descriptorName} needs a top-level license field.`, file });
  const rawId = /^\s*modId\s*=\s*["']([^"']+)["']/m.exec(text)?.[1];
  const id = expand(rawId, props);
  if (!id) issues.push({ severity: "error", code: "toml-modid", message: `${descriptorName} has no [[mods]] modId.`, file });
  else if (!/\$\{/.test(id) && !MOD_ID.test(id)) {
    issues.push({ severity: "error", code: "mod-id-format", message: `Mod id "${id}" must match ^[a-z][a-z0-9_]{1,63}$ (no dashes on NeoForge/Forge).`, file, line: lineOf(text, rawId) });
  }
  for (const match of text.matchAll(/^\s*config\s*=\s*["']([^"']+)["']/gm)) {
    checkMixinConfig(project, module, expand(match[1], props), { file, text }, issues);
  }

  // @Mod annotation must exist and match the descriptor.
  const sources = walk(path.join(module.dir, "src", "main", "java"), { filter: f => f.endsWith(".java") });
  const modClasses = sources.map(f => ({ f, t: readText(f) ?? "" })).filter(({ t }) => /@Mod\s*\(/.test(t));
  if (!modClasses.length) {
    issues.push({ severity: "error", code: "mod-annotation", message: `No @Mod class found in ${path.basename(module.dir)}.`, file });
  } else if (id && !/\$\{/.test(id)) {
    for (const { f, t } of modClasses) {
      const literal = /@Mod\s*\(\s*"([^"]+)"/.exec(t)?.[1];
      if (literal && literal !== id) {
        issues.push({ severity: "error", code: "mod-id-mismatch", message: `@Mod("${literal}") does not match modId "${id}" in ${descriptorName}.`, file: f, line: lineOf(t, "@Mod") });
      }
    }
  }
}

function checkConsistency(project, issues) {
  const ids = new Map();
  for (const module of project.modules) if (module.modId && !/\$\{/.test(module.modId)) ids.set(module.loader, module.modId);
  const distinct = new Set(ids.values());
  if (distinct.size > 1) {
    issues.push({ severity: "warning", code: "mod-id-inconsistent", message: `Mod id differs between loaders: ${[...ids].map(([l, i]) => `${l}=${i}`).join(", ")}.` });
  }
  const id = project.modId ?? [...distinct][0];
  if (id && !/\$\{/.test(id)) {
    const constants = project.modules.flatMap(m => walk(path.join(m.dir, "src", "main", "java"), { filter: f => /Constants\.java$/.test(f) }));
    for (const f of constants) {
      const t = readText(f) ?? "";
      const literal = /MOD_ID\s*=\s*"([^"]+)"/.exec(t)?.[1];
      if (literal && literal !== id) {
        issues.push({ severity: "warning", code: "constants-mod-id", message: `MOD_ID "${literal}" differs from the project mod id "${id}".`, file: f, line: lineOf(t, "MOD_ID") });
      }
    }
    const hasLang = project.modules.some(m => ["main", "generated"].some(s => exists(path.join(m.dir, "src", s, "resources", "assets", id, "lang"))));
    if (!hasLang && project.modules.length) {
      issues.push({ severity: "info", code: "lang-missing", message: `No assets/${id}/lang folder. Add en_us.json for item and block names.` });
    }
  }
}

function checkToolchain(project, issues) {
  const { root } = project;
  if (!project.wrapper.unix && !project.wrapper.windows) {
    issues.push({ severity: "error", code: "wrapper-missing", message: "No Gradle wrapper (gradlew / gradlew.bat). Run `gradle wrapper` once and commit it.", file: project.settingsFile ?? project.buildFile });
  } else if (!exists(path.join(root, "gradle", "wrapper", "gradle-wrapper.jar"))) {
    issues.push({ severity: "error", code: "wrapper-jar", message: "gradle/wrapper/gradle-wrapper.jar is missing. Check .gitignore (it must not ignore *.jar there)." });
  }
  if (project.gradleVersion && project.minecraftVersion && isUnobfuscated(project.minecraftVersion) && compareVersions(project.gradleVersion, "9.4") < 0 && project.loaders.includes("fabric")) {
    issues.push({ severity: "warning", code: "gradle-old", message: `Gradle ${project.gradleVersion} is too old for Fabric Loom on Minecraft ${project.minecraftVersion} (needs 9.4+).`, file: path.join(root, "gradle", "wrapper", "gradle-wrapper.properties") });
  }
  if (!project.minecraftVersion && project.loaders.length) {
    issues.push({ severity: "warning", code: "mc-version", message: "minecraft_version is not set in gradle.properties.", file: project.propertiesFile });
  }
  if (project.requiredJava && project.javaVersion && Number(project.javaVersion) < project.requiredJava) {
    issues.push({ severity: "error", code: "java-version", message: `Minecraft ${project.minecraftVersion} requires Java ${project.requiredJava}, but the build targets Java ${project.javaVersion}.`, file: project.propertiesFile, line: project.propertyLines?.java_version });
  }
}

function checkHygiene(project, issues) {
  const { root } = project;
  const gitignore = readText(path.join(root, ".gitignore"));
  if (gitignore === undefined) {
    issues.push({ severity: "warning", code: "gitignore-missing", message: "No .gitignore. Build output, run folders and .gradle may get committed." });
  } else {
    for (const needed of ["build", ".gradle", "run"]) {
      if (!new RegExp(`^/?\\**/?${needed.replace(".", "\\.")}/?\\s*$`, "m").test(gitignore)) {
        issues.push({ severity: "info", code: "gitignore-entry", message: `.gitignore does not ignore "${needed}/".`, file: path.join(root, ".gitignore") });
      }
    }
  }
  if (!["LICENSE", "LICENSE.md", "LICENSE.txt", "COPYING"].some(n => exists(path.join(root, n)))) {
    issues.push({ severity: "info", code: "license-file", message: "No LICENSE file. Mod hosts expect one." });
  }
  const scan = [project.propertiesFile, path.join(root, "local.properties"), project.buildFile, ...project.modules.map(m => m.buildFile)].filter(Boolean);
  for (const file of new Set(scan)) {
    const text = readText(file);
    if (!text) continue;
    for (const { name, re } of SECRET_PATTERNS) {
      if (re.test(text)) issues.push({ severity: "error", code: "secret", message: `Possible ${name} committed in ${path.basename(file)}. Move it to ~/.gradle/gradle.properties or CI secrets.`, file, line: lineOf(text, re) });
    }
    if (file === project.propertiesFile) {
      text.split(/\r?\n/).forEach((line, i) => {
        if (!line.trim().startsWith("#") && SECRET_KEYS.test(line) && !/\$\{|System\.getenv|findProperty/.test(line)) {
          issues.push({ severity: "warning", code: "secret-key", message: `"${line.split(/[=:]/)[0].trim()}" looks like a credential in the project gradle.properties.`, file, line: i + 1 });
        }
      });
    }
  }
}

function checkAssets(project, issues) {
  const modIds = new Set();
  for (const module of project.modules) {
    if (module.modId && !/\$\{/.test(module.modId)) modIds.add(module.modId);
  }
  if (project.modId && !/\$\{/.test(project.modId)) modIds.add(project.modId);
  if (!modIds.size) modIds.add("examplemod");

  const namespaces = [...new Set([
    ...[...modIds],
    ...project.modules.flatMap(module =>
      walk(path.join(module.dir, "src"), { filter: file => file.endsWith(".json") })
        .map(file => /assets[/\\]([^/\\]+)/.exec(file.replaceAll("\\", "/"))?.[1])
        .filter(Boolean)
    )
  ])];

  for (const module of project.modules) {
    const roots = [
      path.join(module.dir, "src", "main", "resources"),
      path.join(module.dir, "src", "generated", "resources"),
      path.join(module.dir, "src", "client", "resources")
    ];
    const modelFiles = roots.flatMap(root =>
      walk(root, { filter: file => file.endsWith(".json") && /[/\\](?:models|items)[/\\]/.test(file.replaceAll("\\", "/")) })
    );
    for (const file of modelFiles) {
      const data = readJson(file);
      if (!data) continue;
      const refs = [];
      if (typeof data.texture === "string") refs.push(data.texture);
      for (const value of Object.values(data.textures ?? {})) if (typeof value === "string") refs.push(value);
      for (const value of Object.values(data.base ?? {})) if (typeof value === "string") refs.push(value);
      for (const ref of refs) {
        if (ref.startsWith("#")) continue;
        const [namespace, texture] = ref.includes(":") ? ref.split(":", 2) : [namespaces.find(n => n) ?? "minecraft", ref];
        if (namespace === "minecraft" && ["missing", "block/air"].includes(texture)) continue;
        const candidates = [
          path.join(module.dir, "src", "main", "resources", "assets", namespace, "textures", `${texture}.png`),
          path.join(module.dir, "src", "generated", "resources", "assets", namespace, "textures", `${texture}.png`)
        ];
        if (!candidates.some(exists)) {
          issues.push({ severity: "warning", code: "asset-texture-missing", message: `Model texture "${ref}" has no matching PNG.`, file, line: lineOf(readText(file), ref) });
        }
      }
    }

    for (const namespace of namespaces) {
      const langDir = path.join(module.dir, "src", "main", "resources", "assets", namespace, "lang");
      if (!exists(langDir) && !exists(path.join(module.dir, "src", "generated", "resources", "assets", namespace, "lang"))) continue;
      for (const langFile of walk(langDir, { filter: file => file.endsWith(".json") })) {
        if (!readJson(langFile)) issues.push({ severity: "warning", code: "asset-lang-invalid", message: "Language file is not valid JSON.", file: langFile });
      }
    }

    for (const root of roots) {
      for (const metaFile of walk(root, { filter: file => file.endsWith(".png.mcmeta") })) {
        const data = readJson(metaFile);
        if (data?.animation === undefined) continue;
        if (typeof data.animation !== "object" && data.animation !== null) {
          issues.push({ severity: "warning", code: "asset-mcmeta-invalid", message: ".mcmeta animation section must be an object.", file: metaFile });
        } else if (Array.isArray(data.animation?.frames) && data.animation.frames.some(frame => typeof frame !== "number" && typeof frame !== "object")) {
          issues.push({ severity: "warning", code: "asset-mcmeta-invalid", message: ".mcmeta contains an invalid frame entry.", file: metaFile });
        }
      }
    }
  }
}

/** Validate a project root. Returns { project, issues, summary }. */
export function validateProject(root) {
  const project = detectProject(root);
  /** @type {Issue[]} */
  const issues = [];
  if (!project) {
    issues.push({ severity: "error", code: "not-gradle", message: `${root} is not a Gradle project (no settings.gradle or build.gradle).` });
    return { project, issues, summary: summarize(issues) };
  }
  const props = { ...project.properties, version: project.properties.mod_version ?? project.properties.version };
  if (!project.modules.some(m => m.loader !== "common")) {
    issues.push({ severity: "warning", code: "no-loader", message: "No Fabric, NeoForge, Forge or Quilt module was detected." });
  }
  for (const module of project.modules) {
    if (module.loader === "fabric" || module.loader === "quilt") checkFabric(project, module, props, issues);
    if (module.loader === "neoforge" || module.loader === "forge") checkForgeLike(project, module, props, issues);
  }
  checkConsistency(project, issues);
  checkToolchain(project, issues);
  checkHygiene(project, issues);
  checkAssets(project, issues);
  const order = { error: 0, warning: 1, info: 2 };
  issues.sort((a, b) => order[a.severity] - order[b.severity]);
  return { project, issues, summary: summarize(issues) };
}

function summarize(issues) {
  return {
    errors: issues.filter(i => i.severity === "error").length,
    warnings: issues.filter(i => i.severity === "warning").length,
    infos: issues.filter(i => i.severity === "info").length
  };
}
