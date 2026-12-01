import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";
import { entryStatus, entryUrl, loadCatalog } from "../scripts/lib/catalog.mjs";
import { LOADER_LABELS } from "../scripts/lib/project.mjs";
import { LICENSES, SUPPORTED_LOADERS } from "../scripts/lib/scaffold.mjs";
import { settings, type Purpose } from "./config";
import { MARKETPLACE, PLUGIN_ID, type Controller, type CreateOptions } from "./controller";
import type { Project } from "./projects";

type Inbound =
  | { type: "ready" }
  | { type: "gradle"; tasks: string[]; label?: string }
  | { type: "run"; purpose: Purpose; loader?: string; debug?: boolean }
  | { type: "stopTask"; name: string }
  | { type: "command"; id: string; args?: unknown[] }
  | { type: "validate" }
  | { type: "publishCheck" }
  | { type: "openFile"; file: string; line?: number }
  | { type: "loadVersions"; mc?: string; force?: boolean }
  | { type: "applyUpdates"; components: string[] }
  | { type: "loadMinecraft"; snapshots?: boolean }
  | { type: "pickFolder" }
  | { type: "create"; options: CreateOptions }
  | { type: "selectProject"; root: string }
  | { type: "openExternal"; url: string }
  | { type: "copy"; text: string }
  | { type: "openKnowledge"; file: string }
  | { type: "loadCatalog" };

const ALLOWED_COMMANDS = new Set([
  "umm.build", "umm.clean", "umm.refreshDependencies", "umm.stopDaemons", "umm.runTask", "umm.openLatestLog",
  "umm.openCrashReport", "umm.openBuildOutput", "umm.openWorkflow", "umm.openKnowledgeBase", "umm.installAgentPlugin",
  "umm.openSettings", "umm.checkUpdates", "umm.profileClient", "umm.selectProject", "umm.refresh", "workbench.action.openWalkthrough",
  "workbench.view.extension.umm", "workbench.action.files.openFolder", "umm.exploreOpenSource", "umm.publishCheck"
]);

/** Renders Mod Studio in the sidebar view and/or an editor panel; both share one message protocol. */
export class Studio implements vscode.WebviewViewProvider, vscode.Disposable {
  static readonly viewId = "umm.studio";
  private readonly webviews = new Set<vscode.Webview>();
  private panel: vscode.WebviewPanel | undefined;
  private readonly disposables: vscode.Disposable[] = [];

  constructor(private readonly controller: Controller) {
    const push = () => this.pushState();
    this.disposables.push(
      controller.projects.onDidChange(push),
      controller.health.onDidValidate(push),
      controller.onDidChangeRunning(push),
      vscode.workspace.onDidChangeConfiguration(e => e.affectsConfiguration("umm") && push())
    );
  }

  resolveWebviewView(view: vscode.WebviewView): void {
    this.attach(view.webview);
    view.onDidDispose(() => this.webviews.delete(view.webview));
    view.onDidChangeVisibility(() => view.visible && this.pushState());
  }

  openPanel(tab?: string): void {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.One);
    } else {
      this.panel = vscode.window.createWebviewPanel("umm.studioPanel", "Mod Studio", vscode.ViewColumn.One, {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(this.controller.context.extensionUri, "media")]
      });
      this.panel.iconPath = vscode.Uri.joinPath(this.controller.context.extensionUri, "media", "umm.svg");
      this.attach(this.panel.webview);
      this.panel.onDidDispose(() => {
        if (this.panel) this.webviews.delete(this.panel.webview);
        this.panel = undefined;
      });
    }
    if (tab) void this.panel.webview.postMessage({ type: "showTab", tab });
  }

  private attach(webview: vscode.Webview): void {
    webview.options = { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(this.controller.context.extensionUri, "media")] };
    webview.html = this.html(webview);
    webview.onDidReceiveMessage((message: Inbound) => this.handle(webview, message).catch(error => this.fail(webview, error)));
    this.webviews.add(webview);
  }

  private fail(webview: vscode.Webview, error: unknown): void {
    const message = error instanceof Error ? error.message : String(error);
    this.controller.output.error(message);
    void webview.postMessage({ type: "error", message });
  }

  private post(message: unknown): void {
    for (const webview of this.webviews) void webview.postMessage(message);
  }

  // ---------------------------------------------------------------- state

  private summarize(project: Project | undefined) {
    if (!project) return null;
    const rel = (p?: string) => (p ? path.relative(project.root, p) || "." : undefined);
    return {
      root: project.root,
      name: project.name,
      modId: project.modId,
      modName: project.modName,
      modVersion: project.modVersion,
      minecraftVersion: project.minecraftVersion,
      javaVersion: project.javaVersion,
      requiredJava: project.requiredJava,
      gradleVersion: project.gradleVersion,
      multiLoader: project.multiLoader,
      hasWrapper: !!(project.wrapper.windows || project.wrapper.unix),
      modules: project.modules.map(m => ({
        loader: m.loader,
        label: m.label,
        gradlePath: m.gradlePath,
        descriptor: m.descriptor,
        descriptorRel: rel(m.descriptor),
        tasks: m.tasks
      })),
      propertiesFile: project.propertiesFile
    };
  }

  pushState(): void {
    if (!this.webviews.size) return;
    const { projects, health, runningTasks } = this.controller;
    const active = projects.active;
    const result = active ? health.get(active.root) : undefined;
    const s = settings();
    this.post({
      type: "state",
      projects: projects.all.map(p => ({ root: p.root, name: p.modName ?? p.name, modId: p.modId, mc: p.minecraftVersion })),
      active: this.summarize(active),
      health: result
        ? {
            summary: result.summary,
            issues: result.issues.map(i => ({ ...i, rel: i.file && active ? path.relative(active.root, i.file) : undefined }))
          }
        : null,
      running: runningTasks,
      defaults: {
        group: s.newProject.group,
        author: s.newProject.author || os.userInfo().username,
        license: s.newProject.license,
        loaders: s.newProject.loaders,
        minecraftVersion: s.newProject.minecraftVersion,
        location: s.newProject.location || (vscode.workspace.workspaceFolders?.[0] ? path.dirname(vscode.workspace.workspaceFolders[0].uri.fsPath) : os.homedir()),
        includeCi: s.newProject.includeCi,
        initGit: s.newProject.initGit,
        licenses: LICENSES,
        loaderChoices: SUPPORTED_LOADERS.map(l => ({ id: l, label: LOADER_LABELS[l as keyof typeof LOADER_LABELS] }))
      },
      agents: {
        marketplace: MARKETPLACE,
        plugin: PLUGIN_ID,
        mcpEnabled: s.mcpEnabled,
        mcpScript: vscode.Uri.joinPath(this.controller.context.extensionUri, "scripts", "mcp-server.mjs").fsPath
      },
      knowledge: this.controller.knowledgeBase().map(k => ({ title: k.title, file: k.file })),
      version: this.controller.context.extension.packageJSON.version
    });
  }

  // ---------------------------------------------------------------- messages

  private async handle(webview: vscode.Webview, message: Inbound): Promise<void> {
    const c = this.controller;
    switch (message.type) {
      case "ready":
        if (c.projects.active && !c.health.get(c.projects.active.root)) c.validate();
        this.pushState();
        return;
      case "gradle":
        if (Array.isArray(message.tasks) && message.tasks.every(t => typeof t === "string" && /^[\w:\-.=]+$/.test(t))) {
          await c.gradle(message.tasks, message.label);
        }
        return;
      case "run":
        await c.runPurpose(message.purpose, message.loader, !!message.debug);
        return;
      case "stopTask":
        c.stopTask(message.name);
        return;
      case "command":
        if (ALLOWED_COMMANDS.has(message.id)) await vscode.commands.executeCommand(message.id, ...(message.args ?? []));
        return;
      case "validate":
        c.validate();
        return;
      case "publishCheck":
        await c.publishCheck(true);
        return;
      case "openFile": {
        const project = c.projects.active;
        if (!project || !path.resolve(message.file).startsWith(project.root) || !fs.existsSync(message.file)) return;
        const line = Math.max(0, (message.line ?? 1) - 1);
        await vscode.window.showTextDocument(vscode.Uri.file(message.file), { selection: new vscode.Range(line, 0, line, 0), preview: false });
        return;
      }
      case "loadVersions": {
        const project = c.projects.active;
        const mc = message.mc || project?.minecraftVersion;
        if (!mc) return;
        void webview.postMessage({ type: "busy", key: "versions", on: true });
        try {
          const latest = await c.versions.resolve(mc, !!message.force);
          const rows = project && project.minecraftVersion === mc ? (await c.updatePlan(project)).rows : [];
          void webview.postMessage({ type: "versions", mc, latest, rows });
        } finally {
          void webview.postMessage({ type: "busy", key: "versions", on: false });
        }
        return;
      }
      case "applyUpdates": {
        const project = c.projects.active;
        if (!project?.minecraftVersion) return;
        const latest = await c.versions.resolve(project.minecraftVersion);
        const changes = await c.applyUpdates(project, latest, message.components);
        void webview.postMessage({ type: "applied", changes });
        const fresh = c.projects.active;
        if (fresh) void webview.postMessage({ type: "versions", mc: fresh.minecraftVersion, latest, rows: (await c.updatePlan(fresh)).rows });
        return;
      }
      case "loadMinecraft": {
        const list = await c.versions.minecraft(!!message.snapshots);
        void webview.postMessage({ type: "minecraft", list, snapshots: !!message.snapshots });
        return;
      }
      case "pickFolder": {
        const picked = await vscode.window.showOpenDialog({ canSelectFolders: true, canSelectFiles: false, openLabel: "Create Mod Here" });
        if (picked?.[0]) void webview.postMessage({ type: "folderPicked", path: picked[0].fsPath });
        return;
      }
      case "create": {
        try {
          const result = await c.createProject(message.options);
          void webview.postMessage({ type: "created", ok: true, ...result });
        } catch (error) {
          void webview.postMessage({ type: "created", ok: false, error: (error as Error).message });
        }
        return;
      }
      case "selectProject":
        await c.projects.setActive(message.root);
        if (c.projects.active && !c.health.get(message.root)) c.validate();
        return;
      case "openExternal":
        if (/^https:\/\//.test(message.url)) await vscode.env.openExternal(vscode.Uri.parse(message.url));
        return;
      case "copy":
        await vscode.env.clipboard.writeText(String(message.text));
        void vscode.window.setStatusBarMessage("$(check) Copied", 2000);
        return;
      case "loadCatalog": {
        const catalog = loadCatalog(vscode.Uri.joinPath(this.controller.context.extensionUri, "data", "catalog.json").fsPath);
        void webview.postMessage({
          type: "catalog",
          refreshedAt: catalog.refreshedAt,
          categories: catalog.categories,
          entries: catalog.entries.map(e => ({
            id: e.id,
            name: e.name,
            category: e.category,
            summary: e.summary,
            loaders: e.loaders ?? [],
            studyFor: e.studyFor ?? [],
            recommended: !!e.recommended,
            note: e.note,
            supersededBy: e.supersededBy,
            status: entryStatus(e),
            link: entryUrl(e),
            host: e.repo?.split(":")[0],
            license: e.meta?.license,
            stars: e.meta?.stars,
            lastPush: e.meta?.lastPush
          }))
        });
        return;
      }
      case "openKnowledge":
        await c.openKnowledgeBase(message.file);
        return;
    }
  }

  // ---------------------------------------------------------------- html

  private html(webview: vscode.Webview): string {
    const nonce = crypto.randomBytes(16).toString("base64");
    const media = (file: string) => webview.asWebviewUri(vscode.Uri.joinPath(this.controller.context.extensionUri, "media", file));
    const csp = [
      "default-src 'none'",
      `style-src ${webview.cspSource}`,
      `img-src ${webview.cspSource} data:`,
      `font-src ${webview.cspSource}`,
      `script-src 'nonce-${nonce}'`
    ].join("; ");
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="${media("studio.css")}">
<title>Mod Studio</title>
</head>
<body>
<div id="app"><div class="loading">Loading Mod Studio…</div></div>
<script nonce="${nonce}" src="${media("studio.js")}"></script>
</body>
</html>`;
  }

  dispose(): void {
    this.panel?.dispose();
    this.disposables.forEach(d => d.dispose());
  }
}
