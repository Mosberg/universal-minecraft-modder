import * as vscode from "vscode";

export type Purpose = "client" | "server" | "data" | "gametest";

export function settings() {
  const c = vscode.workspace.getConfiguration("umm");
  return {
    javaHome: c.get<string>("javaHome", "").trim(),
    runLoader: c.get<string>("runLoader", "ask"),
    statusBar: c.get<boolean>("statusBar.enabled", true),
    mcpEnabled: c.get<boolean>("mcp.enabled", true),
    configurationCache: c.get<"auto" | "on" | "off">("gradle.configurationCache", "auto"),
    offline: c.get<boolean>("gradle.offline", false),
    stacktrace: c.get<boolean>("gradle.stacktrace", false),
    extraArgs: c.get<string[]>("gradle.extraArgs", []),
    taskOverrides: c.get<Record<string, string>>("gradle.taskOverrides", {}),
    terminalPanel: c.get<"dedicated" | "shared" | "new">("terminal.panel", "dedicated"),
    clearTerminal: c.get<boolean>("terminal.clear", true),
    debugPort: c.get<number>("debug.port", 5005),
    validationEnabled: c.get<boolean>("validation.enabled", true),
    validateOnSave: c.get<boolean>("validation.onSave", true),
    checkUpdatesOnStartup: c.get<boolean>("versions.checkOnStartup", true),
    cacheHours: c.get<number>("versions.cacheHours", 6),
    newProject: {
      minecraftVersion: c.get<string>("newProject.minecraftVersion", ""),
      loaders: c.get<string[]>("newProject.loaders", ["fabric", "neoforge"]),
      group: c.get<string>("newProject.group", "com.example"),
      author: c.get<string>("newProject.author", ""),
      license: c.get<string>("newProject.license", "MIT"),
      location: c.get<string>("newProject.defaultLocation", ""),
      includeCi: c.get<boolean>("newProject.includeGithubActions", true),
      initGit: c.get<boolean>("newProject.initGit", true),
      openIn: c.get<string>("newProject.openIn", "ask")
    }
  };
}

export type Settings = ReturnType<typeof settings>;
