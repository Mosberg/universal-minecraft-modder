// Locate dev-run logs and crash reports (run/, runs/<name>/, run/<name>/ in every module).
import fs from "node:fs";
import path from "node:path";
import fsSync from "node:fs";

const SIGNATURES_FILE = new URL("../../data/crash-signatures.json", import.meta.url);

function crashMatches(text) {
  let signatures = [];
  try {
    signatures = JSON.parse(fsSync.readFileSync(SIGNATURES_FILE, "utf8")).signatures ?? [];
  } catch {
    return [];
  }
  const lower = text.toLowerCase();
  return signatures.flatMap(signature =>
    signature.patterns.some(pattern => {
      try {
        return new RegExp(pattern, "i").test(lower);
      } catch {
        return lower.includes(pattern.toLowerCase());
      }
    }) ? [{ id: signature.id, cause: signature.cause, fix: signature.fix }] : []
  );
}

/**
 * @param {string[]} files
 * @returns {{ file: string, mtime: number }[]}
 */
function newest(files) {
  return files
    .map(file => {
      try {
        return { file, mtime: fs.statSync(file).mtimeMs };
      } catch {
        return undefined;
      }
    })
    .filter(entry => entry !== undefined)
    .sort((a, b) => b.mtime - a.mtime);
}

function collect(dir, depth, match, out) {
  if (depth < 0) return out;
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!["mods", "saves", "resourcepacks", "shaderpacks", "libraries", "assets", "versions", "world"].includes(entry.name)) {
        collect(full, depth - 1, match, out);
      }
    } else if (match(full)) out.push(full);
  }
  return out;
}

function runDirs(project) {
  const bases = [project.root, ...(project.modules ?? []).map(m => m.dir)];
  return [...new Set(bases)].flatMap(base => ["run", "runs"].map(d => path.join(base, d))).filter(d => fs.existsSync(d));
}

/**
 * Newest first.
 * @returns {{ file: string, mtime: number }[]}
 */
export function findLatestLogs(project) {
  const files = runDirs(project).flatMap(dir => collect(dir, 3, f => path.basename(f) === "latest.log" || path.basename(f) === "debug.log", []));
  return newest(files);
}

/**
 * Newest first.
 * @returns {{ file: string, mtime: number }[]}
 */
export function findCrashReports(project) {
  const files = runDirs(project).flatMap(dir => collect(dir, 3, f => path.basename(path.dirname(f)) === "crash-reports" && f.endsWith(".txt"), []));
  return newest(files);
}

/** Last `lines` lines of a text file. */
export function tail(file, lines = 200) {
  try {
    const text = fs.readFileSync(file, "utf8");
    return text.split(/\r?\n/).slice(-lines).join("\n");
  } catch {
    return "";
  }
}

/** Pull the interesting part out of a Minecraft crash report. */
export function summarizeCrash(file) {
  let text = "";
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    return undefined;
  }
  const description = /^Description:\s*(.+)$/m.exec(text)?.[1];
  const exceptionStart = text.indexOf("\n\n", text.indexOf("Description:"));
  const exception = exceptionStart > 0 ? text.slice(exceptionStart + 2).split(/\n\n/)[0].split("\n").slice(0, 25).join("\n") : undefined;
  const suspected = /Suspected Mods?:\s*(.+)$/m.exec(text)?.[1];
  const matches = crashMatches(text);
  return { file, description, suspected, exception, matches };
}
