// Runs inside the VS Code extension host (loaded by @vscode/test-electron). No test framework needed.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vscode = require("vscode");

const EXT_ID = "mosberg.universal-minecraft-modder";
const project = process.env.UMM_IT_PROJECT;

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(fn, timeoutMs, label) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const value = await fn();
    if (value) return value;
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

const tests = [
  ["activates and registers every contributed command", async () => {
    const ext = vscode.extensions.getExtension(EXT_ID);
    assert.ok(ext, "extension found");
    await ext.activate();
    const all = await vscode.commands.getCommands(true);
    const contributed = ext.packageJSON.contributes.commands.map(c => c.command);
    const missing = contributed.filter(c => !all.includes(c));
    assert.deepEqual(missing, [], `missing commands: ${missing}`);
  }],

  ["detects the project and provides loader tasks", async () => {
    const tasks = await waitFor(async () => {
      const t = await vscode.tasks.fetchTasks({ type: "umm" });
      return t.length ? t : undefined;
    }, 15000, "umm tasks");
    const names = tasks.map(t => t.definition.task);
    for (const expected of ["build", ":fabric:runClient", ":neoforge:runClient", ":neoforge:runData"]) {
      assert.ok(names.includes(expected), `task ${expected} in ${names.join(", ")}`);
    }
  }],

  ["shows validation problems for a broken descriptor and clears them after the fix", async () => {
    const file = path.join(project, "fabric", "src", "main", "resources", "fabric.mod.json");
    const original = fs.readFileSync(file, "utf8");
    const broken = original.replace(/("main": \[")[^"]+(")/, "$1com.example.it_mod.fabric.Missing$2");
    assert.notEqual(broken, original, "entrypoint rewritten");
    fs.writeFileSync(file, broken);
    await vscode.commands.executeCommand("umm.validate");
    const diags = await waitFor(() => {
      const d = vscode.languages.getDiagnostics(vscode.Uri.file(file)).filter(x => x.source === "Minecraft Modder");
      return d.length ? d : undefined;
    }, 10000, "diagnostics");
    assert.ok(diags.some(d => d.code === "entrypoint-missing"), "entrypoint-missing reported");
    fs.writeFileSync(file, original);
    await vscode.commands.executeCommand("umm.validate");
    await waitFor(() => !vscode.languages.getDiagnostics(vscode.Uri.file(file)).some(x => x.source === "Minecraft Modder"), 10000, "diagnostics cleared");
  }],

  ["opens Mod Studio as a webview panel", async () => {
    await vscode.commands.executeCommand("umm.openStudio");
    await waitFor(() => vscode.window.tabGroups.all.flatMap(g => g.tabs).some(t => t.input instanceof vscode.TabInputWebview && t.label === "Mod Studio"), 10000, "Mod Studio tab");
    await vscode.commands.executeCommand("umm.exploreOpenSource");
  }],

  ["runs a real Gradle task through the wrapper", async () => {
    if (process.env.UMM_IT_GRADLE !== "1") return "skipped (no JAVA_HOME)";
    const task = (await vscode.tasks.fetchTasks({ type: "umm" })).find(t => t.definition.task === "clean");
    assert.ok(task, "clean task");
    const exit = new Promise(resolve => {
      const sub = vscode.tasks.onDidEndTaskProcess(e => {
        if (e.execution.task.definition.task === "clean") {
          sub.dispose();
          resolve(e.exitCode);
        }
      });
    });
    await vscode.tasks.executeTask(task);
    const code = await Promise.race([exit, sleep(10 * 60_000).then(() => "timeout")]);
    assert.equal(code, 0, `gradle clean exit code ${code}`);
  }]
];

exports.run = async function run() {
  let failed = 0;
  for (const [name, fn] of tests) {
    try {
      const note = await fn();
      console.log(`  ✔ ${name}${typeof note === "string" ? ` - ${note}` : ""}`);
    } catch (error) {
      failed++;
      console.error(`  ✖ ${name}\n    ${error.stack ?? error}`);
    }
  }
  console.log(`${tests.length - failed}/${tests.length} integration tests passed`);
  if (failed) throw new Error(`${failed} integration test(s) failed`);
};
