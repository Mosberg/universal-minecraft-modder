import { execFile } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { findCrashReports, findLatestLogs, summarizeCrash } from "../scripts/lib/logs.mjs";
import { publishCheck as scanPublish } from "../scripts/lib/release.mjs";
import { applyVersions, checkOptions, scaffold } from "../scripts/lib/scaffold.mjs";
import { planUpdates } from "../scripts/lib/versions.mjs";
import { settings, type Purpose } from "./config";
import { HealthService } from "./diagnostics";
import { createGradleTask, waitForPort } from "./gradle";
import { ProjectService, type Module, type Project } from "./projects";
import { VersionService } from "./versions";

export interface CreateOptions {
  modId: string;
  modName?: string;
  group?: string;
  author?: string;
  description?: string;
  license?: string;
  loaders?: string[];
  minecraftVersion?: string;
  destination: string;
  includeCi?: boolean;
  includeSpotless?: boolean;
  includePublishing?: boolean;
  includeDevConveniences?: boolean;
  includeVersionCatalog?: boolean;
  includeStonecutter?: boolean;
  initGit?: boolean;
  openIn?: string;
  resolveVersions?: boolean;
}

export const MARKETPLACE = "Mosberg/universal-minecraft-modder";
export const PLUGIN_ID = "universal-minecraft-modder@universal-minecraft-modder";

const PURPOSE_LABEL: Record<Purpose, string> = { client: "Client", server: "Server", data: "Data Generation", gametest: "Game Tests" };

/** All user-facing actions. Commands, the Mod Studio webview and the status bar call into this. */
export class Controller implements vscode.Disposable {
  private readonly running = new Map<string, vscode.TaskExecution>();
  private readonly runningEmitter = new vscode.EventEmitter<void>();
  readonly onDidChangeRunning = this.runningEmitter.event;
  private readonly disposables: vscode.Disposable[] = [this.runningEmitter];

  constructor(
    readonly context: vscode.ExtensionContext,
    readonly projects: ProjectService,
    readonly health: HealthService,
    readonly versions: VersionService,
    readonly output: vscode.LogOutputChannel
  ) {
    this.disposables.push(
      vscode.tasks.onDidStartTask(e => {
        if (e.execution.task.definition.type !== "umm") return;
        this.running.set(e.execution.task.name, e.execution);
        this.runningEmitter.fire();
      }),
      vscode.tasks.onDidEndTaskProcess(e => {
        if (e.execution.task.definition.type !== "umm") return;
        this.running.delete(e.execution.task.name);
        this.runningEmitter.fire();
        this.output.info(`Task "${e.execution.task.name}" exited with ${e.exitCode}`);
        if (e.exitCode && e.exitCode !== 0) void this.onTaskFailed(e.execution.task.name);
      }),
      vscode.tasks.onDidEndTask(e => {
        if (this.running.delete(e.execution.task.name)) this.runningEmitter.fire();
      })
    );
  }

  get runningTasks(): string[] {
    return [...this.running.keys()];
  }

  stopTask(name: string): void {
    this.running.get(name)?.terminate();
  }

  // ---------------------------------------------------------------- Gradle

  async gradle(tasks: string[], label?: string, project?: Project, args?: string[]): Promise<vscode.TaskExecution | undefined> {
    const target = project ?? (await this.projects.require());
    if (!target) return undefined;
    if (!target.wrapper.windows && !target.wrapper.unix) {
      const go = await vscode.window.showWarningMessage(
        `${target.name} has no Gradle wrapper; falling back to a global "gradle".`,
        "Continue",
        "Cancel"
      );
      if (go !== "Continue") return undefined;
    }
    const task = createGradleTask(target, tasks, { label: label ?? `${target.name}: ${tasks.join(" ")}`, args });
    this.output.info(`Running ${tasks.join(" ")} in ${target.root}`);
    return vscode.tasks.executeTask(task);
  }

  async runPurpose(purpose: Purpose, loader?: string, debug = false): Promise<void> {
    const project = await this.projects.require();
    if (!project) return;
    let module: Module | undefined;
    if (purpose === "gametest" && !project.modules.some(m => m.loader !== "common")) {
      module = project.modules[0];
    } else {
      module = await this.projects.pickModule(project, purpose, loader);
    }
    if (!module) return;
    const taskName = this.projects.taskFor(module, purpose);
    if (!taskName) return;
    const taskPath = module.gradlePath ? `${module.gradlePath}:${taskName}` : taskName;
    const label = `${debug ? "Debug " : ""}${module.label} ${PURPOSE_LABEL[purpose]}`;
    const execution = await this.gradle([taskPath], label, project, debug ? ["--debug-jvm"] : undefined);
    if (execution && debug) await this.attachDebugger(project, label);
  }

  async profileClient(loader?: string): Promise<void> {
    const project = await this.projects.require();
    if (!project) return;
    const module = await this.projects.pickModule(project, "client", loader);
    if (!module) return;
    const taskName = module.tasks.client;
    if (!taskName) return;
    const taskPath = module.gradlePath ? `${module.gradlePath}:${taskName}` : taskName;
    await this.gradle([taskPath], "Profile Client", project, ["-PummJfr=true"]);
  }

  private async attachDebugger(project: Project, label: string): Promise<void> {
    if (!vscode.extensions.getExtension("vscjava.vscode-java-debug")) {
      const choice = await vscode.window.showWarningMessage(
        "Debugger for Java (vscjava.vscode-java-debug) is required to attach to Minecraft.",
        "Install"
      );
      if (choice) await vscode.commands.executeCommand("workbench.extensions.installExtension", "vscjava.vscode-java-debug");
      return;
    }
    const port = settings().debugPort;
    const ready = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: `Waiting for ${label} to open debug port ${port}…`, cancellable: true },
      (_progress, token) => {
        let started = false;
        return waitForPort(port, () => {
          if (this.running.has(label)) started = true;
          return token.isCancellationRequested || (started && !this.running.has(label));
        });
      }
    );
    if (!ready) return;
    const folder = vscode.workspace.getWorkspaceFolder(vscode.Uri.file(project.root));
    await vscode.debug.startDebugging(folder, {
      type: "java",
      name: `Attach: ${label}`,
      request: "attach",
      hostName: "localhost",
      port
    });
  }

  async runTaskPicker(): Promise<void> {
    const project = await this.projects.require();
    if (!project) return;
    const common = ["build", "clean", "check", "test", "assemble", "dependencies", "javaToolchains", "tasks --all"];
    const moduleTasks = project.modules.flatMap(m =>
      Object.values(m.tasks).map(t => (m.gradlePath ? `${m.gradlePath}:${t}` : String(t)))
    );
    const recent = this.context.workspaceState.get<string[]>("umm.recentTasks", []);
    const items: vscode.QuickPickItem[] = [
      ...recent.map(label => ({ label, description: "recent" })),
      ...[...new Set([...moduleTasks, ...common])].filter(t => !recent.includes(t)).map(label => ({ label }))
    ];
    const quick = vscode.window.createQuickPick();
    quick.items = items;
    quick.placeholder = "Gradle task(s) and arguments, e.g. :fabric:runClient --info";
    quick.onDidChangeValue(value => {
      quick.items = value && !items.some(i => i.label === value) ? [{ label: value, description: "custom" }, ...items] : items;
    });
    const value = await new Promise<string | undefined>(resolve => {
      quick.onDidAccept(() => resolve(quick.selectedItems[0]?.label ?? quick.value));
      quick.onDidHide(() => resolve(undefined));
      quick.show();
    });
    quick.dispose();
    if (!value?.trim()) return;
    await this.context.workspaceState.update("umm.recentTasks", [value, ...recent.filter(r => r !== value)].slice(0, 8));
    await this.gradle(value.trim().split(/\s+/), undefined, project);
  }

  private async onTaskFailed(name: string): Promise<void> {
    const project = this.projects.active;
    const actions = ["Diagnose", "Open Log"];
    const choice = await vscode.window.showErrorMessage(`Minecraft task "${name}" failed.`, ...actions);
    if (!project) return;
    if (choice === "Open Log") await this.openLatestLog();
    if (choice === "Diagnose") {
      const crash = findCrashReports(project)[0];
      if (crash && Date.now() - crash.mtime < 10 * 60_000) await this.openCrashReport();
      else {
        this.validate(true);
        await vscode.commands.executeCommand("workbench.actions.view.problems");
      }
    }
  }

  // ---------------------------------------------------------------- Health

  validate(reveal = false) {
    const project = this.projects.active;
    if (!project) return undefined;
    const result = this.health.validate(project, settings().validationEnabled);
    if (reveal) {
      const { errors, warnings } = result.summary;
      const message = `${project.modName ?? project.name}: ${errors} error(s), ${warnings} warning(s).`;
      if (errors) void vscode.window.showErrorMessage(message, "Show Problems").then(c => c && vscode.commands.executeCommand("workbench.actions.view.problems"));
      else void vscode.window.showInformationMessage(message);
    }
    return result;
  }

  async publishCheck(reveal = false) {
    const project = this.projects.active;
    if (!project) return undefined;
    const result = scanPublish(project.root);
    if (reveal) {
      const message = result.summary.errors
        ? `Release check found ${result.summary.errors} error(s).`
        : "Release check passed.";
      if (result.summary.errors) {
        const choice = await vscode.window.showErrorMessage(message, "Show Output");
        if (choice) {
          for (const issue of result.issues) this.output.error(`[${issue.code}] ${issue.message}`);
          this.output.show(true);
        }
      } else {
        await vscode.window.showInformationMessage(message);
      }
    }
    return result;
  }

  // ---------------------------------------------------------------- Versions

  async updatePlan(project: Project, force = false) {
    if (!project.minecraftVersion) throw new Error("minecraft_version is not set in gradle.properties");
    const latest = await this.versions.resolve(project.minecraftVersion, force);
    return { latest, rows: planUpdates(project, latest) };
  }

  async checkUpdates(interactive: boolean): Promise<void> {
    const project = interactive ? await this.projects.require() : this.projects.active;
    if (!project?.minecraftVersion) {
      if (interactive) void vscode.window.showWarningMessage("Set minecraft_version in gradle.properties to check for updates.");
      return;
    }
    try {
      const { latest, rows } = await this.updatePlan(project, interactive);
      const outdated = rows.filter(r => r.status === "outdated");
      if (!outdated.length) {
        if (interactive) void vscode.window.showInformationMessage(`${project.name}: toolchain is up to date for Minecraft ${project.minecraftVersion}.`);
        return;
      }
      const summary = outdated.map(r => `${r.label} ${r.current} → ${r.latest}`).join(", ");
      const choice = await vscode.window.showInformationMessage(
        `${outdated.length} update(s) for ${project.name}: ${summary}`,
        "Apply All",
        "Review in Studio"
      );
      if (choice === "Apply All") await this.applyUpdates(project, latest, outdated.map(r => r.component));
      if (choice === "Review in Studio") await vscode.commands.executeCommand("umm.openStudio", "versions");
    } catch (error) {
      if (interactive) void vscode.window.showErrorMessage(`Version check failed: ${(error as Error).message}`);
      this.output.warn(`Version check failed: ${(error as Error).message}`);
    }
  }

  async applyUpdates(project: Project, latest: Record<string, unknown>, components: string[]): Promise<string[]> {
    const changes = applyVersions(project, latest, components);
    this.projects.refresh();
    if (changes.length) {
      this.output.info(`Updated ${project.name}:\n  ${changes.join("\n  ")}`);
      const choice = await vscode.window.showInformationMessage(
        `Updated ${changes.length} version(s). Refresh dependencies now?`,
        "Refresh Dependencies"
      );
      if (choice) await this.gradle(["build", "--refresh-dependencies"], `${project.name}: refresh dependencies`, this.projects.find(project.root));
    }
    return changes;
  }

  // ---------------------------------------------------------------- Scaffolding

  async createProject(options: CreateOptions): Promise<{ dir: string; notes: string[] }> {
    const problems = checkOptions(options);
    if (problems.length) throw new Error(problems.join(" "));
    const scaffoldOptions = {
      ...options,
      templateDir: vscode.Uri.joinPath(this.context.extensionUri, "templates", "multi-loader").fsPath,
      versions: undefined as Record<string, string> | undefined
    };
    const result = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: `Creating ${options.modName ?? options.modId}…` },
      async progress => {
        if (options.minecraftVersion && options.resolveVersions !== false) {
          progress.report({ message: "resolving latest versions" });
          try {
            const v = await this.versions.resolve(options.minecraftVersion);
            scaffoldOptions.versions = Object.fromEntries(
              Object.entries(v).filter(([k, val]) => typeof val === "string" && !["minecraft", "java", "resolvedAt"].includes(k))
            ) as Record<string, string>;
          } catch (error) {
            this.output.warn(`Could not resolve versions, using template defaults: ${(error as Error).message}`);
          }
        }
        progress.report({ message: "copying template" });
        const created = scaffold(scaffoldOptions);
        if (options.initGit ?? settings().newProject.initGit) {
          progress.report({ message: "git init" });
          await new Promise<void>(resolve => execFile("git", ["init", "-q"], { cwd: created.dir }, () => resolve()));
        }
        return created;
      }
    );
    this.output.info(`Created ${result.dir} (${result.files} files)`);
    result.notes.forEach(n => this.output.info(`  note: ${n}`));
    void this.openCreated(result.dir, options.openIn ?? settings().newProject.openIn, result.notes);
    return { dir: result.dir, notes: result.notes };
  }

  private async openCreated(dir: string, mode: string, notes: string[]): Promise<void> {
    const uri = vscode.Uri.file(dir);
    if (mode === "ask") {
      const choice = await vscode.window.showInformationMessage(
        `Created ${path.basename(dir)}.${notes.length ? " " + notes.join(" ") : ""}`,
        "Open in New Window",
        "Open Here",
        "Add to Workspace"
      );
      mode = choice === "Open in New Window" ? "newWindow" : choice === "Open Here" ? "currentWindow" : choice === "Add to Workspace" ? "addToWorkspace" : "none";
    }
    if (mode === "newWindow") await vscode.commands.executeCommand("vscode.openFolder", uri, { forceNewWindow: true });
    if (mode === "currentWindow") await vscode.commands.executeCommand("vscode.openFolder", uri, { forceReuseWindow: true });
    if (mode === "addToWorkspace") {
      vscode.workspace.updateWorkspaceFolders(vscode.workspace.workspaceFolders?.length ?? 0, 0, { uri });
    }
  }

  // ---------------------------------------------------------------- Logs & files

  async openLatestLog(): Promise<void> {
    const project = await this.projects.require();
    if (!project) return;
    const logs = findLatestLogs(project);
    if (!logs.length) {
      void vscode.window.showInformationMessage("No run logs yet. Start a client or server first.");
      return;
    }
    const pick =
      logs.length === 1
        ? logs[0]
        : (
            await vscode.window.showQuickPick(
              logs.map(l => ({ label: path.relative(project.root, l.file), description: new Date(l.mtime).toLocaleString(), log: l })),
              { placeHolder: "Open which log?" }
            )
          )?.log;
    if (!pick) return;
    const editor = await vscode.window.showTextDocument(vscode.Uri.file(pick.file), { preview: false });
    const last = editor.document.lineCount - 1;
    editor.revealRange(new vscode.Range(last, 0, last, 0));
  }

  async openCrashReport(): Promise<void> {
    const project = await this.projects.require();
    if (!project) return;
    const crash = findCrashReports(project)[0];
    if (!crash) {
      void vscode.window.showInformationMessage("No crash reports found. 🎉");
      return;
    }
    await vscode.window.showTextDocument(vscode.Uri.file(crash.file), { preview: false });
    const summary = summarizeCrash(crash.file);
    if (summary?.description) {
      void vscode.window.showWarningMessage(`Crash: ${summary.description}${summary.suspected ? ` (suspected: ${summary.suspected})` : ""}`);
    }
  }

  async revealBuildOutput(): Promise<void> {
    const project = await this.projects.require();
    if (!project) return;
    const libs = project.modules
      .map(m => path.join(m.dir, "build", "libs"))
      .concat(path.join(project.root, "build", "libs"))
      .filter(d => fs.existsSync(d));
    if (!libs.length) {
      const choice = await vscode.window.showInformationMessage("Nothing built yet.", "Build Now");
      if (choice) await this.gradle(["build"], undefined, project);
      return;
    }
    await vscode.commands.executeCommand("revealFileInOS", vscode.Uri.file(libs[0]));
  }

  async openWorkflow(): Promise<void> {
    await vscode.commands.executeCommand("markdown.showPreview", vscode.Uri.joinPath(this.context.extensionUri, "workflows", "minecraft-mod-workflow.md"));
  }

  knowledgeBase(): { title: string; file: string }[] {
    const dir = vscode.Uri.joinPath(this.context.extensionUri, "dev_docs", "knowledge-base").fsPath;
    try {
      return fs
        .readdirSync(dir)
        .filter(f => f.endsWith(".md"))
        .map(f => ({ title: f.replace(/\.md$/, "").replace(/_/g, " "), file: path.join(dir, f) }));
    } catch {
      return [];
    }
  }

  async openKnowledgeBase(file?: string): Promise<void> {
    let target = file;
    if (!target) {
      const pick = await vscode.window.showQuickPick(
        this.knowledgeBase().map(k => ({ label: k.title, file: k.file })),
        { placeHolder: "Open a knowledge-base article" }
      );
      target = pick?.file;
    }
    if (target && this.knowledgeBase().some(k => k.file === target)) {
      await vscode.commands.executeCommand("markdown.showPreview", vscode.Uri.file(target));
    }
  }

  async installAgentPlugin(): Promise<void> {
    const options = [
      {
        label: "$(terminal) Claude Code",
        detail: `/plugin marketplace add ${MARKETPLACE}  then  /plugin install ${PLUGIN_ID}`,
        text: `/plugin marketplace add ${MARKETPLACE}\n/plugin install ${PLUGIN_ID}`
      },
      {
        label: "$(copilot) GitHub Copilot CLI",
        detail: `copilot plugin marketplace add ${MARKETPLACE}  then  copilot plugin install ${PLUGIN_ID}`,
        text: `copilot plugin marketplace add ${MARKETPLACE}\ncopilot plugin install ${PLUGIN_ID}`
      },
      {
        label: "$(extensions) VS Code agent plugins / other",
        detail: `Add the marketplace repository ${MARKETPLACE} (manifest: .claude-plugin/marketplace.json)`,
        text: MARKETPLACE
      },
      {
        label: "$(plug) MCP server only",
        detail: "Already registered for Copilot in VS Code (setting umm.mcp.enabled). Copy a stdio config for other clients.",
        text: JSON.stringify(
          {
            mcpServers: {
              "minecraft-modder": { command: "node", args: [vscode.Uri.joinPath(this.context.extensionUri, "scripts", "mcp-server.mjs").fsPath] }
            }
          },
          null,
          2
        )
      }
    ];
    const pick = await vscode.window.showQuickPick(options, { placeHolder: "Copy the install commands for…", matchOnDetail: true });
    if (!pick) return;
    await vscode.env.clipboard.writeText(pick.text);
    void vscode.window.showInformationMessage("Copied to the clipboard.");
  }

  dispose(): void {
    this.disposables.forEach(d => d.dispose());
  }
}
