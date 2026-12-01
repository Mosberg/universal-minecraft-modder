#!/usr/bin/env node
// Render Mod Studio screenshots from the real webview code (media/studio.js + studio.css) in headless
// Chrome/Edge with a mock VS Code API, a dark theme and realistic data.
// Output: dev_docs/assets/screenshots/studio-<tab>.png. Browser: $CHROME_PATH or a well-known install path.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { entryStatus, entryUrl, loadCatalog } from "../lib/catalog.mjs";
import { abs, readJson, readText } from "./lib.mjs";

const TABS = ["home", "create", "versions", "health", "explore", "ai"];
const OUT_DIR = "dev_docs/assets/screenshots";
const WORK_DIR = ".site/shots";

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  ].filter(Boolean);
  return candidates.find(p => fs.existsSync(p));
}

// VS Code "Dark Modern"-like theme tokens used by studio.css.
const THEME = {
  "--vscode-font-family": "-apple-system, 'Segoe UI', Ubuntu, sans-serif",
  "--vscode-font-size": "13px",
  "--vscode-editor-font-family": "'Cascadia Code', Consolas, monospace",
  "--vscode-foreground": "#cccccc",
  "--vscode-descriptionForeground": "#9d9d9d",
  "--vscode-sideBar-background": "#181818",
  "--vscode-editor-background": "#1f1f1f",
  "--vscode-panel-border": "#2b2b2b",
  "--vscode-button-background": "#0078d4",
  "--vscode-button-foreground": "#ffffff",
  "--vscode-button-hoverBackground": "#026ec1",
  "--vscode-button-secondaryBackground": "#313131",
  "--vscode-button-secondaryForeground": "#cccccc",
  "--vscode-button-secondaryHoverBackground": "#3c3c3c",
  "--vscode-input-background": "#313131",
  "--vscode-input-foreground": "#cccccc",
  "--vscode-input-border": "#3c3c3c",
  "--vscode-focusBorder": "#0078d4",
  "--vscode-badge-background": "#616161",
  "--vscode-badge-foreground": "#f8f8f8",
  "--vscode-errorForeground": "#f85149",
  "--vscode-editorWarning-foreground": "#cca700",
  "--vscode-editorInfo-foreground": "#3794ff",
  "--vscode-textLink-foreground": "#4daafc",
  "--vscode-textCodeBlock-background": "#2b2b2b",
  "--vscode-toolbar-hoverBackground": "#2a2d2e",
  "--vscode-inputValidation-errorBorder": "#be1100"
};

function mockData() {
  const v = readJson("data/versions.json");
  const t = v.toolchain;
  const catalog = loadCatalog();
  const root = "C:/Users/dev/mods/crystal_lamps";
  const project = {
    root,
    name: "crystal_lamps",
    modId: "crystal_lamps",
    modName: "Crystal Lamps",
    modVersion: "0.1.0",
    minecraftVersion: v.minecraft.release,
    javaVersion: t.java,
    requiredJava: Number(t.java),
    gradleVersion: t.gradle,
    multiLoader: true,
    hasWrapper: true,
    modules: [
      { loader: "common", label: "Common", gradlePath: ":common", tasks: { gametest: "test" } },
      { loader: "fabric", label: "Fabric", gradlePath: ":fabric", descriptor: `${root}/fabric/src/main/resources/fabric.mod.json`, descriptorRel: "fabric/src/main/resources/fabric.mod.json", tasks: { client: "runClient", server: "runServer", data: "runDatagen", gametest: "test" } },
      { loader: "neoforge", label: "NeoForge", gradlePath: ":neoforge", descriptor: `${root}/neoforge/src/main/resources/META-INF/neoforge.mods.toml`, descriptorRel: "neoforge/src/main/resources/META-INF/neoforge.mods.toml", tasks: { client: "runClient", server: "runServer", data: "runData", gametest: "runGameTestServer" } }
    ],
    propertiesFile: `${root}/gradle.properties`
  };
  const state = {
    type: "state",
    projects: [{ root, name: "Crystal Lamps", modId: "crystal_lamps", mc: v.minecraft.release }],
    active: project,
    health: {
      summary: { errors: 1, warnings: 1, infos: 1 },
      issues: [
        { severity: "error", code: "entrypoint-missing", message: "Entrypoint \"client\" class dev.example.crystal_lamps.fabric.CrystalLampsClient was not found in any source set.", file: `${root}/fabric/src/main/resources/fabric.mod.json`, rel: "fabric/src/main/resources/fabric.mod.json", line: 12 },
        { severity: "warning", code: "fabric-mod-configs-26", message: "modImplementation/modCompileOnly are for remapping Loom. Use implementation/compileOnly on 26.1+.", file: `${root}/fabric/build.gradle`, rel: "fabric/build.gradle", line: 18 },
        { severity: "info", code: "license-file", message: "No LICENSE file. Mod hosts expect one." }
      ]
    },
    running: ["Fabric Client"],
    defaults: {
      group: "dev.example", author: "Steve", license: "MIT", loaders: ["fabric", "neoforge"], minecraftVersion: "",
      location: "C:/Users/dev/mods", includeCi: true, initGit: true,
      licenses: ["MIT", "Apache-2.0", "LGPL-3.0-only", "GPL-3.0-only", "MPL-2.0", "ARR"],
      loaderChoices: [{ id: "fabric", label: "Fabric" }, { id: "neoforge", label: "NeoForge" }]
    },
    agents: { marketplace: "Mosberg/universal-minecraft-modder", plugin: "universal-minecraft-modder@universal-minecraft-modder", mcpEnabled: true, mcpScript: "~/.vscode/extensions/mosberg.universal-minecraft-modder/scripts/mcp-server.mjs" },
    knowledge: readJson("data/docs.json").sections.find(s => s.title === "Knowledge Base").pages.slice(0, 4).map(p => ({ title: p.title, file: p.path })),
    version: readJson("package.json").version
  };
  const latest = { minecraft: v.minecraft.release, ...t, errors: {}, resolvedAt: `${v.checkedAt}T09:00:00Z` };
  const rows = [
    { component: "gradle", label: "Gradle", key: "gradle-wrapper.properties", current: t.gradle, latest: t.gradle, status: "ok" },
    { component: "loom", label: "Fabric Loom", key: "loom_version", current: t.loom, latest: t.loom, status: "ok" },
    { component: "fabricLoader", label: "Fabric Loader", key: "fabric_loader_version", current: t.fabricLoader, latest: t.fabricLoader, status: "ok" },
    { component: "fabricApi", label: "Fabric API", key: "fabric_api_version", current: "0.166.2+26.3", latest: t.fabricApi, status: "outdated" },
    { component: "moddev", label: "NeoForge ModDevGradle", key: "moddev_version", current: t.moddev, latest: t.moddev, status: "ok" },
    { component: "neoforge", label: "NeoForge", key: "neoforge_version", current: "26.3.0.97", latest: t.neoforge, status: "outdated" }
  ];
  const minecraft = [v.minecraft.release, "26.2", "26.1.2", "26.1", "1.21.11", "1.21.1", "1.20.1"].map(version => ({ version, stable: true }));
  const catalogMsg = {
    type: "catalog",
    refreshedAt: catalog.refreshedAt,
    categories: catalog.categories,
    entries: catalog.entries.map(e => ({
      id: e.id, name: e.name, category: e.category, summary: e.summary, loaders: e.loaders ?? [], studyFor: e.studyFor ?? [],
      recommended: !!e.recommended, note: e.note, supersededBy: e.supersededBy, status: entryStatus(e), link: entryUrl(e),
      host: e.repo?.split(":")[0], license: e.meta?.license, stars: e.meta?.stars, lastPush: e.meta?.lastPush
    }))
  };
  return { state, versions: { type: "versions", mc: v.minecraft.release, latest, rows }, minecraft: { type: "minecraft", list: minecraft, snapshots: false }, catalog: catalogMsg };
}

function harness(tab, data) {
  const css = readText("media/studio.css");
  const js = readText("media/studio.js");
  const vars = Object.entries(THEME).map(([k, v]) => `${k}: ${v};`).join(" ");
  const initial = {
    tab,
    form: tab === "create" ? { name: "Crystal Lamps", modId: "crystal_lamps", group: "dev.example", author: "Steve", description: "Glowing crystal lamps.", license: "MIT", loaders: ["fabric", "neoforge"], destination: "C:/Users/dev/mods", includeCi: true, initGit: true, resolve: true, mc: data.state.active.minecraftVersion } : undefined,
    touchedId: true,
    explore: { q: "", category: "", loader: "", inactive: false, recommended: true }
  };
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>:root { ${vars} } body { background: var(--vscode-sideBar-background); } ${css}</style></head>
<body><div id="app"></div>
<script>
const DATA = ${JSON.stringify(data)};
const reply = m => setTimeout(() => window.postMessage(m, "*"), 0);
window.acquireVsCodeApi = () => ({
  getState: () => (${JSON.stringify(initial)}),
  setState: () => {},
  postMessage: m => {
    if (m.type === "ready") reply(DATA.state);
    if (m.type === "loadMinecraft") reply(DATA.minecraft);
    if (m.type === "loadVersions") reply(DATA.versions);
    if (m.type === "loadCatalog") reply(DATA.catalog);
  }
});
</script>
<script>${js}</script>
</body></html>`;
}

export function renderScreenshots({ width = 520, height = 980 } = {}) {
  const browser = findBrowser();
  if (!browser) throw new Error("No Chrome/Edge/Chromium found. Set CHROME_PATH.");
  const data = mockData();
  fs.mkdirSync(abs(WORK_DIR), { recursive: true });
  fs.mkdirSync(abs(OUT_DIR), { recursive: true });
  const written = [];
  for (const tab of TABS) {
    const html = abs(path.join(WORK_DIR, `${tab}.html`));
    fs.writeFileSync(html, harness(tab, data));
    const out = abs(path.join(OUT_DIR, `studio-${tab}.png`));
    const userData = abs(path.join(WORK_DIR, "profile"));
    const r = spawnSync(browser, [
      "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--no-default-browser-check",
      `--user-data-dir=${userData}`, "--force-device-scale-factor=1", `--window-size=${width},${height}`,
      "--virtual-time-budget=5000", `--screenshot=${out}`, pathToFileURL(html).href
    ], { encoding: "utf8", timeout: 60000 });
    if (!fs.existsSync(out)) throw new Error(`Screenshot failed for ${tab}: ${r.stderr || r.error}`);
    written.push(path.relative(abs("."), out));
  }
  return written;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
if (isMain) console.log(renderScreenshots().join("\n"));
