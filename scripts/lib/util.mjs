// Small helpers shared by the CLI and the VS Code extension. No VS Code imports here.
import fs from "node:fs";
import path from "node:path";

/** Directories never worth scanning or copying. */
export const IGNORED_DIRS = new Set([
  ".git", ".gradle", ".idea", ".vscode", "build", "out", "bin", "run", "runs", "node_modules", "logs", ".kotlin"
]);

export function exists(p) {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

export function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

export function readText(p) {
  try {
    return fs.readFileSync(p, "utf8");
  } catch {
    return undefined;
  }
}

export function readJson(p) {
  const text = readText(p);
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** 1-based line number of the first match of `needle` (string or RegExp) in `text`. */
export function lineOf(text, needle) {
  if (!text) return undefined;
  const index = typeof needle === "string" ? text.indexOf(needle) : text.search(needle);
  if (index < 0) return undefined;
  return text.slice(0, index).split("\n").length;
}

/**
 * Parse a Java .properties file (the subset Gradle uses).
 * @returns {{ values: Record<string,string>, lines: Record<string,number> }}
 */
export function parseProperties(text) {
  const values = {};
  const lines = {};
  (text ?? "").split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#") || line.startsWith("!")) return;
    const match = /^([^=:\s]+)\s*[=:]\s*(.*)$/.exec(line);
    if (!match) return;
    values[match[1]] = match[2].trim();
    lines[match[1]] = i + 1;
  });
  return { values, lines };
}

/** Set (or append) keys in .properties text while keeping comments and order. */
export function setProperties(text, updates) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  const pending = new Map(Object.entries(updates));
  const result = lines.map(line => {
    const match = /^(\s*)([^#!=:\s]+)(\s*[=:]\s*)(.*)$/.exec(line);
    if (match && pending.has(match[2])) {
      const value = pending.get(match[2]);
      pending.delete(match[2]);
      return `${match[1]}${match[2]}${match[3]}${value}`;
    }
    return line;
  });
  while (result.length && result[result.length - 1] === "") result.pop();
  for (const [key, value] of pending) result.push(`${key}=${value}`);
  return result.join(eol) + eol;
}

/** Remove keys from .properties text. */
export function removeProperties(text, keys) {
  const drop = new Set(keys);
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  return text
    .split(/\r?\n/)
    .filter(line => {
      const match = /^\s*([^#!=:\s]+)\s*[=:]/.exec(line);
      return !(match && drop.has(match[1]));
    })
    .join(eol);
}

export function parseVersionCatalog(root) {
  const file = path.join(root, "gradle", "libs.versions.toml");
  const text = readText(file);
  if (text === undefined) return { file: undefined, values: {}, text: undefined };
  const values = {};
  const start = text.search(/^\[versions\]\s*$/m);
  const remainder = start >= 0 ? text.slice(start).replace(/^\[versions\]\s*\r?\n/, "") : "";
  const next = remainder.search(/^\[[^\]]+\]\s*$/m);
  const section = next >= 0 ? remainder.slice(0, next) : remainder;
  for (const match of section.matchAll(/^([A-Za-z0-9_-]+)\s*=\s*["']([^"']+)["']\s*(?:#.*)?$/gm)) {
    values[match[1].replace(/-/g, "_")] = match[2];
  }
  return { file, values, text };
}

/** Replace ${key} placeholders using the given map; unknown keys are kept. */
export function expand(value, props) {
  if (typeof value !== "string") return value;
  return value.replace(/\$\{([\w.]+)\}/g, (all, key) => (key in props ? props[key] : all));
}

/** Numeric-aware version comparison. Returns <0, 0, >0. */
export function compareVersions(a, b) {
  const pa = String(a).split(/[.+\-]/);
  const pb = String(b).split(/[.+\-]/);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] ?? "0";
    const y = pb[i] ?? "0";
    const nx = Number(x);
    const ny = Number(y);
    if (!Number.isNaN(nx) && !Number.isNaN(ny)) {
      if (nx !== ny) return nx - ny;
    } else if (x !== y) {
      return x < y ? -1 : 1;
    }
  }
  return 0;
}

/** Java release required by a Minecraft version ("1.20.1", "1.21.11", "26.3", ...). */
export function javaForMinecraft(mc) {
  if (!mc) return undefined;
  const parts = String(mc).split(/[.\-]/).map(Number);
  if (parts[0] >= 2) return 25; // 26.x Game Drops and later
  const minor = parts[1] ?? 0;
  const patch = parts[2] ?? 0;
  if (minor <= 16) return 8;
  if (minor === 17) return 16;
  if (minor < 20 || (minor === 20 && patch <= 4)) return 17;
  return 21;
}

/** True when the Minecraft version ships unobfuscated (26.1+). */
export function isUnobfuscated(mc) {
  return Number(String(mc).split(".")[0]) >= 2;
}

/** Recursively list files below `dir`, skipping IGNORED_DIRS. */
export function walk(dir, { maxDepth = 12, filter } = {}, depth = 0, out = []) {
  if (depth > maxDepth) return out;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) walk(full, { maxDepth, filter }, depth + 1, out);
    } else if (!filter || filter(full)) {
      out.push(full);
    }
  }
  return out;
}

export function toPosix(p) {
  return p.split(path.sep).join("/");
}
