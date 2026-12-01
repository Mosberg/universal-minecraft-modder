import * as vscode from "vscode";

const channelName = "Universal Minecraft Modder";

function getWorkspaceFolder(): vscode.WorkspaceFolder | undefined {
  return vscode.workspace.workspaceFolders?.[0];
}

function gradleExecutable(folder: vscode.WorkspaceFolder): string {
  return process.platform === "win32" ? "gradlew.bat" : "./gradlew";
}

function environment(folder: vscode.WorkspaceFolder): NodeJS.ProcessEnv {
  const javaHome = vscode.workspace.getConfiguration("umm").get<string>("javaHome");
  return javaHome ? { ...process.env, JAVA_HOME: javaHome } : process.env;
}

function runGradle(folder: vscode.WorkspaceFolder, args: string[], name: string): vscode.Terminal {
  const terminal = vscode.window.createTerminal({
    name,
    cwd: folder.uri.fsPath,
    env: environment(folder)
  });
  terminal.sendText(`${gradleExecutable(folder)} ${args.join(" ")}`);
  terminal.show();
  return terminal;
}

async function scaffoldProject(): Promise<void> {
  const target = await vscode.window.showOpenDialog({
    canSelectFolders: true,
    canSelectFiles: false,
    canSelectMany: false,
    openLabel: "Create Mod Project"
  });
  if (!target?.[0]) {
    return;
  }

  const modId = await vscode.window.showInputBox({
    prompt: "Mod ID (lowercase, digits, hyphens)",
    validateInput: value => /^[a-z][a-z0-9_-]*$/.test(value) ? undefined : "Use a lowercase mod ID"
  });
  if (!modId) {
    return;
  }

  const template = vscode.Uri.joinPath(vscode.Uri.file(__dirname), "..", "templates", "multi-loader");
  await vscode.workspace.fs.copy(template, vscode.Uri.joinPath(target[0], modId), { overwrite: false });

  const docs = await vscode.workspace.openTextDocument(vscode.Uri.joinPath(target[0], modId, "README.md"));
  await vscode.window.showTextDocument(docs);
  await vscode.commands.executeCommand("vscode.openFolder", vscode.Uri.joinPath(target[0], modId), true);
}

export function activate(context: vscode.ExtensionContext): void {
  const output = vscode.window.createOutputChannel(channelName);

  context.subscriptions.push(
    vscode.commands.registerCommand("umm.newMultiLoaderProject", scaffoldProject),
    vscode.commands.registerCommand("umm.build", () => {
      const folder = getWorkspaceFolder();
      if (folder) runGradle(folder, ["build", "--configuration-cache"], "Minecraft Build");
    }),
    vscode.commands.registerCommand("umm.runClient", () => {
      const folder = getWorkspaceFolder();
      if (folder) runGradle(folder, [":fabric:runClient"], "Minecraft Fabric Client");
    }),
    vscode.commands.registerCommand("umm.runServer", () => {
      const folder = getWorkspaceFolder();
      if (folder) runGradle(folder, [":fabric:runServer"], "Minecraft Fabric Server");
    }),
    vscode.commands.registerCommand("umm.generateData", () => {
      const folder = getWorkspaceFolder();
      if (folder) runGradle(folder, [":fabric:runDatagen"], "Minecraft Data Generation");
    }),
    vscode.commands.registerCommand("umm.runTests", () => {
      const folder = getWorkspaceFolder();
      if (folder) runGradle(folder, [":fabric:test", ":fabric:runGametest"], "Minecraft Game Tests");
    }),
    vscode.commands.registerCommand("umm.validate", () => {
      const folder = getWorkspaceFolder();
      if (!folder) return;
      output.clear();
      output.appendLine(`Validating ${folder.uri.fsPath}`);
      runGradle(folder, ["check", "--configuration-cache"], "Minecraft Validation");
    }),
    vscode.commands.registerCommand("umm.openWorkflow", async () => {
      const uri = vscode.Uri.joinPath(vscode.Uri.file(__dirname), "..", "workflows", "minecraft-mod-workflow.md");
      const document = await vscode.workspace.openTextDocument(uri);
      await vscode.window.showTextDocument(document);
    }),
    output
  );

  context.subscriptions.push(
    vscode.tasks.registerTaskProvider("umm", {
      provideTasks() {
        const folder = getWorkspaceFolder();
        if (!folder) return [];
        return ["build", "check", "runClient", "runServer", "runDatagen"].map(task =>
          new vscode.Task(
            { type: "umm", task },
            folder,
            task,
            "umm",
            new vscode.ShellExecution(`${gradleExecutable(folder)} ${task === "runClient" ? ":fabric:runClient" : task === "runServer" ? ":fabric:runServer" : task === "runDatagen" ? ":fabric:runDatagen" : task}`),
            []
          )
        );
      },
      resolveTask(task) {
        return task;
      }
    })
  );
}

export function deactivate(): void {}
