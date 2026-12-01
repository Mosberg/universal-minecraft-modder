import * as path from "node:path";
import * as vscode from "vscode";
import { detectProject, findProjectRoots, LOADER_LABELS } from "../scripts/lib/project.mjs";
import { settings, type Purpose } from "./config";

export type Project = NonNullable<ReturnType<typeof detectProject>>;
export type Module = Project["modules"][number];

const WATCH_GLOB =
  "**/{gradle.properties,settings.gradle,settings.gradle.kts,build.gradle,build.gradle.kts,fabric.mod.json,quilt.mod.json,neoforge.mods.toml,mods.toml,gradle-wrapper.properties,*.mixins.json}";

/** Discovers Minecraft Gradle projects in the workspace and tracks the active one. */
export class ProjectService implements vscode.Disposable {
  private projects: Project[] = [];
  private activeRoot: string | undefined;
  private timer: NodeJS.Timeout | undefined;
  private readonly emitter = new vscode.EventEmitter<void>();
  private readonly fileEmitter = new vscode.EventEmitter<vscode.Uri>();
  private readonly disposables: vscode.Disposable[] = [];
  readonly onDidChange = this.emitter.event;
  /** Fires for every relevant build/descriptor file change (used for re-validation). */
  readonly onDidChangeFile = this.fileEmitter.event;

  constructor(private readonly context: vscode.ExtensionContext) {
    this.activeRoot = context.workspaceState.get<string>("umm.activeProject");
    const watcher = vscode.workspace.createFileSystemWatcher(WATCH_GLOB);
    const changed = (uri: vscode.Uri) => {
      this.fileEmitter.fire(uri);
      this.scheduleRefresh();
    };
    this.disposables.push(
      watcher,
      watcher.onDidChange(changed),
      watcher.onDidCreate(changed),
      watcher.onDidDelete(changed),
      vscode.workspace.onDidChangeWorkspaceFolders(() => this.scheduleRefresh()),
      this.emitter,
      this.fileEmitter
    );
  }

  refresh(): void {
    const folders = (vscode.workspace.workspaceFolders ?? []).filter(f => f.uri.scheme === "file");
    const roots = [...new Set(folders.flatMap(f => findProjectRoots(f.uri.fsPath, 3)))];
    this.projects = roots
      .map(root => {
        try {
          return detectProject(root);
        } catch {
          return undefined;
        }
      })
      .filter((p): p is Project => !!p && p.isMinecraft)
      .sort((a, b) => a.root.localeCompare(b.root));
    if (!this.projects.some(p => p.root === this.activeRoot)) this.activeRoot = this.projects[0]?.root;
    void vscode.commands.executeCommand("setContext", "umm.hasProject", this.projects.length > 0);
    void vscode.commands.executeCommand("setContext", "umm.multiProject", this.projects.length > 1);
    this.emitter.fire();
  }

  scheduleRefresh(delay = 400): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.refresh(), delay);
  }

  get all(): readonly Project[] {
    return this.projects;
  }

  get active(): Project | undefined {
    return this.projects.find(p => p.root === this.activeRoot);
  }

  find(root: string | undefined): Project | undefined {
    return root ? this.projects.find(p => path.resolve(p.root) === path.resolve(root)) : undefined;
  }

  async setActive(root: string): Promise<void> {
    if (!this.find(root)) return;
    this.activeRoot = root;
    await this.context.workspaceState.update("umm.activeProject", root);
    this.emitter.fire();
  }

  /** Active project, or ask when there are several and none is chosen. */
  async require(): Promise<Project | undefined> {
    if (this.active) return this.active;
    if (!this.projects.length) {
      const choice = await vscode.window.showWarningMessage(
        "No Minecraft mod project found in this workspace.",
        "Create Mod Project",
        "Open Folder…"
      );
      if (choice === "Create Mod Project") await vscode.commands.executeCommand("umm.newProject");
      if (choice === "Open Folder…") await vscode.commands.executeCommand("vscode.openFolder");
      return undefined;
    }
    return this.pickProject();
  }

  async pickProject(): Promise<Project | undefined> {
    if (this.projects.length <= 1) return this.projects[0];
    const pick = await vscode.window.showQuickPick(
      this.projects.map(p => ({
        label: p.modName ?? p.name,
        description: `${p.modId ?? ""} · MC ${p.minecraftVersion ?? "?"} · ${p.loaders.map(l => LOADER_LABELS[l as keyof typeof LOADER_LABELS]).join(" + ")}`,
        detail: p.root,
        picked: p.root === this.activeRoot,
        root: p.root
      })),
      { placeHolder: "Select the active Minecraft project" }
    );
    if (!pick) return undefined;
    await this.setActive(pick.root);
    return this.find(pick.root);
  }

  /** Task name for a module action, honoring umm.gradle.taskOverrides. */
  taskFor(module: Module, purpose: Purpose): string | undefined {
    const override = settings().taskOverrides[`${module.loader}.${purpose}`];
    return override || (module.tasks as Partial<Record<Purpose, string>>)[purpose];
  }

  /** Choose the loader module for an action (setting, single module, or picker with last choice first). */
  async pickModule(project: Project, purpose: Purpose, loader?: string): Promise<Module | undefined> {
    const candidates = project.modules.filter(m => m.loader !== "common" && this.taskFor(m, purpose));
    if (!candidates.length) {
      void vscode.window.showWarningMessage(`No loader module in ${project.name} supports "${purpose}".`);
      return undefined;
    }
    const wanted = loader ?? (settings().runLoader !== "ask" ? settings().runLoader : undefined);
    const direct = wanted ? candidates.find(m => m.loader === wanted) : undefined;
    if (direct) return direct;
    if (candidates.length === 1) return candidates[0];

    const last = this.context.workspaceState.get<string>("umm.lastLoader");
    const items = candidates
      .map(m => ({ label: m.label, description: `${m.gradlePath || "(root)"}:${this.taskFor(m, purpose)}`, module: m }))
      .sort((a, b) => Number(b.module.loader === last) - Number(a.module.loader === last));
    const pick = await vscode.window.showQuickPick(items, { placeHolder: `Which loader? (${purpose})` });
    if (pick) await this.context.workspaceState.update("umm.lastLoader", pick.module.loader);
    return pick?.module;
  }

  dispose(): void {
    if (this.timer) clearTimeout(this.timer);
    this.disposables.forEach(d => d.dispose());
  }
}
