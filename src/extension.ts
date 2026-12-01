import * as vscode from "vscode";
import { LOADER_LABELS } from "../scripts/lib/project.mjs";
import { settings, type Purpose } from "./config";
import { Controller } from "./controller";
import { HealthService } from "./diagnostics";
import { createGradleTask, TASK_TYPE } from "./gradle";
import { ProjectService } from "./projects";
import { Studio } from "./studio";
import { VersionService } from "./versions";

export function activate(context: vscode.ExtensionContext): void {
  const output = vscode.window.createOutputChannel("Minecraft Modder", { log: true });
  const projects = new ProjectService(context);
  const health = new HealthService();
  const versions = new VersionService(context);
  const controller = new Controller(context, projects, health, versions, output);
  const studio = new Studio(controller);
  const statusBar = vscode.window.createStatusBarItem("umm.status", vscode.StatusBarAlignment.Left, 50);
  statusBar.name = "Minecraft Modder";
  statusBar.command = "umm.openStudio";

  context.subscriptions.push(output, projects, health, controller, studio, statusBar);
  context.subscriptions.push(vscode.window.registerWebviewViewProvider(Studio.viewId, studio, { webviewOptions: { retainContextWhenHidden: true } }));

  // ---------------------------------------------------------------- commands
  const run = (purpose: Purpose, debug = false) => (loader?: string) => controller.runPurpose(purpose, typeof loader === "string" ? loader : undefined, debug);
  const commands: Record<string, (...args: any[]) => unknown> = {
    "umm.openStudio": (tab?: string) => studio.openPanel(typeof tab === "string" ? tab : undefined),
    "umm.newProject": () => studio.openPanel("create"),
    "umm.exploreOpenSource": () => studio.openPanel("explore"),
    "umm.newMultiLoaderProject": () => studio.openPanel("create"),
    "umm.build": () => controller.gradle(["build"]),
    "umm.clean": () => controller.gradle(["clean"]),
    "umm.runClient": run("client"),
    "umm.runServer": run("server"),
    "umm.debugClient": run("client", true),
    "umm.debugServer": run("server", true),
    "umm.profileClient": (loader?: string) => controller.profileClient(typeof loader === "string" ? loader : undefined),
    "umm.generateData": run("data"),
    "umm.runTests": run("gametest"),
    "umm.runTask": () => controller.runTaskPicker(),
    "umm.refreshDependencies": () => controller.gradle(["build", "--refresh-dependencies"], "Refresh dependencies"),
    "umm.stopDaemons": () => controller.gradle(["--stop"], "Stop Gradle daemons"),
    "umm.validate": () => controller.validate(true),
    "umm.publishCheck": () => controller.publishCheck(true),
    "umm.checkUpdates": () => controller.checkUpdates(true),
    "umm.selectProject": () => projects.pickProject(),
    "umm.openLatestLog": () => controller.openLatestLog(),
    "umm.openCrashReport": () => controller.openCrashReport(),
    "umm.openBuildOutput": () => controller.revealBuildOutput(),
    "umm.openWorkflow": () => controller.openWorkflow(),
    "umm.openKnowledgeBase": (file?: string) => controller.openKnowledgeBase(typeof file === "string" ? file : undefined),
    "umm.installAgentPlugin": () => controller.installAgentPlugin(),
    "umm.refresh": () => {
      projects.refresh();
      health.clear();
      if (projects.active) controller.validate();
    },
    "umm.openSettings": () => vscode.commands.executeCommand("workbench.action.openSettings", "@ext:mosberg.universal-minecraft-modder")
  };
  for (const [id, handler] of Object.entries(commands)) {
    context.subscriptions.push(vscode.commands.registerCommand(id, handler));
  }

  // ---------------------------------------------------------------- tasks
  context.subscriptions.push(
    vscode.tasks.registerTaskProvider(TASK_TYPE, {
      provideTasks() {
        return projects.all.flatMap(project => {
          const prefix = projects.all.length > 1 ? `${project.name}: ` : "";
          const tasks = ["build", "clean", "check"].map(t => createGradleTask(project, [t], { label: `${prefix}${t}` }));
          for (const module of project.modules) {
            for (const purpose of ["client", "server", "data", "gametest"] as Purpose[]) {
              const name = projects.taskFor(module, purpose);
              if (!name) continue;
              const path = module.gradlePath ? `${module.gradlePath}:${name}` : name;
              tasks.push(createGradleTask(project, [path], { label: `${prefix}${module.label} ${purpose}` }));
            }
          }
          return tasks;
        });
      },
      resolveTask(task) {
        const definition = task.definition as { task?: string; project?: string };
        const project = projects.find(definition.project) ?? projects.active;
        if (!project || !definition.task) return undefined;
        const resolved = createGradleTask(project, definition.task.split(/\s+/), { label: task.name });
        // VS Code requires the original definition object on resolved tasks.
        return new vscode.Task(task.definition, task.scope ?? vscode.TaskScope.Workspace, task.name, task.source, resolved.execution, resolved.problemMatchers);
      }
    })
  );

  // ---------------------------------------------------------------- MCP server for Copilot agent mode
  const lm = vscode.lm as typeof vscode.lm | undefined;
  if (lm?.registerMcpServerDefinitionProvider) {
    const changed = new vscode.EventEmitter<void>();
    context.subscriptions.push(
      changed,
      projects.onDidChange(() => changed.fire()),
      vscode.workspace.onDidChangeConfiguration(e => e.affectsConfiguration("umm.mcp.enabled") && changed.fire()),
      lm.registerMcpServerDefinitionProvider("umm.mcp", {
        onDidChangeMcpServerDefinitions: changed.event,
        provideMcpServerDefinitions: () => {
          if (!settings().mcpEnabled) return [];
          const script = vscode.Uri.joinPath(context.extensionUri, "scripts", "mcp-server.mjs").fsPath;
          const definition = new vscode.McpStdioServerDefinition(
            "Minecraft Modder",
            process.execPath,
            [script],
            { ELECTRON_RUN_AS_NODE: "1" },
            context.extension.packageJSON.version
          );
          if (projects.active) definition.cwd = vscode.Uri.file(projects.active.root);
          return [definition];
        }
      })
    );
  }

  // ---------------------------------------------------------------- status bar
  const updateStatus = () => {
    const project = projects.active;
    if (!project || !settings().statusBar) {
      statusBar.hide();
      return;
    }
    const running = controller.runningTasks;
    const result = health.get(project.root);
    const loaders = project.loaders.map(l => LOADER_LABELS[l as keyof typeof LOADER_LABELS]).join("+");
    const problems = result ? (result.summary.errors ? ` $(error) ${result.summary.errors}` : result.summary.warnings ? ` $(warning) ${result.summary.warnings}` : " $(pass)") : "";
    statusBar.text = running.length
      ? `$(sync~spin) ${running[0]}${running.length > 1 ? ` +${running.length - 1}` : ""}`
      : `$(package) MC ${project.minecraftVersion ?? "?"} · ${loaders || "Gradle"}${problems}`;
    const tooltip = new vscode.MarkdownString(undefined, true);
    tooltip.isTrusted = { enabledCommands: ["umm.openStudio", "umm.validate", "umm.selectProject", "umm.build", "umm.runClient"] };
    tooltip.appendMarkdown(`**${project.modName ?? project.name}** \`${project.modId ?? "?"}\` ${project.modVersion ?? ""}\n\n`);
    tooltip.appendMarkdown(`Minecraft ${project.minecraftVersion ?? "?"} · Java ${project.javaVersion ?? "?"} · Gradle ${project.gradleVersion ?? "?"}\n\n`);
    if (result) tooltip.appendMarkdown(`Health: ${result.summary.errors} error(s), ${result.summary.warnings} warning(s)\n\n`);
    tooltip.appendMarkdown(`[$(rocket) Studio](command:umm.openStudio) · [$(tools) Build](command:umm.build) · [$(play) Client](command:umm.runClient) · [$(checklist) Validate](command:umm.validate)`);
    if (projects.all.length > 1) tooltip.appendMarkdown(` · [$(list-selection) Switch](command:umm.selectProject)`);
    statusBar.tooltip = tooltip;
    statusBar.backgroundColor = result?.summary.errors ? new vscode.ThemeColor("statusBarItem.errorBackground") : undefined;
    statusBar.show();
  };
  context.subscriptions.push(
    projects.onDidChange(updateStatus),
    health.onDidValidate(updateStatus),
    controller.onDidChangeRunning(updateStatus),
    vscode.workspace.onDidChangeConfiguration(e => e.affectsConfiguration("umm") && updateStatus())
  );

  // ---------------------------------------------------------------- validation on change
  let validateTimer: NodeJS.Timeout | undefined;
  const revalidate = () => {
    if (!settings().validationEnabled || !settings().validateOnSave) return;
    if (validateTimer) clearTimeout(validateTimer);
    validateTimer = setTimeout(() => {
      for (const project of projects.all) health.validate(project);
    }, 700);
  };
  context.subscriptions.push(
    projects.onDidChangeFile(revalidate),
    vscode.workspace.onDidSaveTextDocument(doc => {
      if (/\.(java|kt|json|toml|gradle|kts|properties|cfg|accesswidener)$/.test(doc.fileName) && projects.all.some(p => doc.fileName.startsWith(p.root))) revalidate();
    }),
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration("umm.validation.enabled") && !settings().validationEnabled) health.clear();
    }),
    { dispose: () => validateTimer && clearTimeout(validateTimer) }
  );

  // ---------------------------------------------------------------- startup
  projects.refresh();
  if (settings().validationEnabled) for (const project of projects.all) health.validate(project);
  updateStatus();
  if (settings().checkUpdatesOnStartup && projects.active) {
    setTimeout(() => void controller.checkUpdates(false), 5000);
  }
  output.info(`Universal Minecraft Modder ${context.extension.packageJSON.version} activated (${projects.all.length} project(s)).`);
}

export function deactivate(): void {}
