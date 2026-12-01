import * as net from "node:net";
import * as vscode from "vscode";
import { settings } from "./config";
import type { Project } from "./projects";

export const TASK_TYPE = "umm";

export interface GradleRunOptions {
  /** Terminal / task label. */
  label?: string;
  /** Extra arguments for this run only (e.g. --debug-jvm). */
  args?: string[];
}

/** Build the Gradle argument list from user settings. */
export function gradleArgs(tasks: string[], extra: string[] = []): string[] {
  const s = settings();
  const args = [...tasks, ...extra];
  if (s.configurationCache === "on") args.push("--configuration-cache");
  if (s.configurationCache === "off") args.push("--no-configuration-cache");
  if (s.offline) args.push("--offline");
  if (s.stacktrace) args.push("--stacktrace");
  args.push(...s.extraArgs);
  return args;
}

/**
 * Create a VS Code task that runs the project's Gradle wrapper.
 * Uses cmd.exe on Windows and `sh gradlew` elsewhere so it works regardless of the user's default
 * terminal shell (PowerShell, Git Bash, zsh) and of a missing executable bit on gradlew.
 */
export function createGradleTask(project: Project, tasks: string[], options: GradleRunOptions = {}): vscode.Task {
  const s = settings();
  const env: Record<string, string> = {};
  if (s.javaHome) env.JAVA_HOME = s.javaHome;

  let execution: vscode.ShellExecution;
  const args = gradleArgs(tasks, options.args);
  if (process.platform === "win32") {
    // Explicit ".\" path: cmd.exe skips the current directory when NoDefaultCurrentDirectoryInExePath is
    // set (common hardening), and a relative path avoids quote stripping for project paths with spaces.
    execution = new vscode.ShellExecution(project.wrapper.windows ? ".\\gradlew.bat" : "gradle", args, {
      cwd: project.root,
      env,
      executable: "cmd.exe",
      shellArgs: ["/d", "/c"]
    });
  } else {
    execution = project.wrapper.unix
      ? new vscode.ShellExecution("sh", ["./gradlew", ...args], { cwd: project.root, env })
      : new vscode.ShellExecution("gradle", args, { cwd: project.root, env });
  }

  const label = options.label ?? tasks.join(" ");
  const scope = vscode.workspace.getWorkspaceFolder(vscode.Uri.file(project.root)) ?? vscode.TaskScope.Workspace;
  const task = new vscode.Task({ type: TASK_TYPE, task: tasks.join(" "), project: project.root }, scope, label, "Minecraft", execution, ["$umm-javac"]);
  task.presentationOptions = {
    reveal: vscode.TaskRevealKind.Always,
    focus: false,
    clear: s.clearTerminal,
    showReuseMessage: false,
    panel:
      s.terminalPanel === "shared"
        ? vscode.TaskPanelKind.Shared
        : s.terminalPanel === "new"
          ? vscode.TaskPanelKind.New
          : vscode.TaskPanelKind.Dedicated
  };
  if (tasks.some(t => /(^|:)(build|assemble|jar)$/.test(t))) task.group = vscode.TaskGroup.Build;
  else if (tasks.some(t => /(^|:)(test|check|runGameTestServer|runGametest)$/.test(t))) task.group = vscode.TaskGroup.Test;
  return task;
}

/** Wait until something listens on localhost:port (JDWP from --debug-jvm). */
export function waitForPort(port: number, isCancelled: () => boolean, timeoutMs = 10 * 60_000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  return new Promise(resolve => {
    const attempt = () => {
      if (isCancelled() || Date.now() > deadline) return resolve(false);
      const socket = net.connect({ host: "127.0.0.1", port });
      socket.once("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.once("error", () => {
        socket.destroy();
        setTimeout(attempt, 1000);
      });
    };
    attempt();
  });
}
