import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const INDEX_FILE_NAMES = /\.(?:jar|class|dat|mca|mcc|nbt|litematic|schem|schematic)$/i;
const INDEX_DIR_NAMES = /(^|\/)(?:run|saves|world|crash-reports|logs|logs\/|\.gradle|build)(?:\/|$)/i;
const SECRET_NAMES = /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|mrp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)\b/;

function gitIndexFiles(root) {
  try {
    return execFileSync("git", ["-C", root, "ls-files", "-z"], { encoding: "utf8", maxBuffer: 10 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] })
      .split("\0")
      .filter(Boolean);
  } catch {
    return [];
  }
}

function walkFiles(root) {
  const out = [];
  const visit = dir => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name === ".git" || entry.name === "node_modules" || entry.name === ".gradle") continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(file);
      else out.push(file);
    }
  };
  visit(root);
  return out;
}

function scanJar(jarFile) {
  const issues = [];
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "umm-publish-"));
  try {
    execFileSync("jar", ["tf", jarFile], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch {
    issues.push({ severity: "error", code: "publish-jar-unreadable", message: `Could not inspect jar: ${path.basename(jarFile)}.`, file: jarFile });
  }

  try {
    execFileSync("jar", ["xf", jarFile], { cwd: temp, stdio: "ignore" });
  } catch {
    return issues;
  }

  const licenseName = fs.existsSync(path.join(temp, "LICENSE"))
    || fs.existsSync(path.join(temp, "LICENSE.txt"))
    || fs.existsSync(path.join(temp, "META-INF"))
      && fs.readdirSync(path.join(temp, "META-INF"), { withFileTypes: true })
        .some(entry => /^LICENSE/i.test(entry.name));
  if (!licenseName) issues.push({ severity: "error", code: "publish-jar-license", message: `Built jar lacks a license file: ${path.basename(jarFile)}.`, file: jarFile });

  for (const file of walkFiles(temp)) {
    const relative = path.relative(temp, file).replaceAll("\\", "/");
    if (/^net\/minecraft(?:\/|$)/.test(relative)) {
      issues.push({ severity: "error", code: "publish-jar-minecraft", message: `Built jar contains vanilla Minecraft classes: ${relative}`, file: jarFile });
    }
    if (/\.(?:class|java|kt|properties|json|toml|txt|mf)$/i.test(relative)) {
      let text;
      try {
        text = fs.readFileSync(file);
        if (text.length > 2 * 1024 * 1024) continue;
        text = text.toString("utf8");
      } catch {
        continue;
      }
      if (text.includes("${")) issues.push({ severity: "error", code: "publish-jar-placeholder", message: `Built jar contains unresolved placeholders: ${relative}`, file: jarFile });
      if (SECRET_NAMES.test(text)) issues.push({ severity: "error", code: "publish-jar-secret", message: `Built jar contains a possible credential: ${relative}`, file: jarFile });
    }
  }

  fs.rmSync(temp, { recursive: true, force: true });
  return issues;
}

export function publishCheck(root) {
  const issues = [];
  const resolved = path.resolve(root);
  for (const rel of gitIndexFiles(resolved)) {
    const normalized = rel.replaceAll("\\", "/");
    if (INDEX_FILE_NAMES.test(normalized) || INDEX_DIR_NAMES.test(normalized)) {
      issues.push({ severity: "error", code: "publish-index-artifact", message: `Release artifact or game data is tracked: ${normalized}`, file: path.join(resolved, rel) });
    }
  }

  for (const file of walkFiles(resolved)) {
    const rel = path.relative(resolved, file).replaceAll("\\", "/");
    if (rel.startsWith("node_modules/") || rel.startsWith(".git/") || rel.startsWith(".gradle/")) continue;
    if (file.endsWith(".jar")) {
      if (/(?:^|\/)(?:build|out|libs)\//.test(rel)) issues.push(...scanJar(file));
    } else if (/\.(?:properties|toml|json|gradle|kts|yaml|yml|txt|env|pem|key)$/.test(rel)) {
      try {
        const text = fs.readFileSync(file, "utf8");
        if (SECRET_NAMES.test(text)) issues.push({ severity: "error", code: "publish-index-secret", message: `Possible credential tracked or present: ${rel}`, file });
      } catch {}
    }
  }
  return { root: resolved, issues, summary: {
    errors: issues.filter(i => i.severity === "error").length,
    warnings: issues.filter(i => i.severity === "warning").length,
    infos: issues.filter(i => i.severity === "info").length
  } };
}
