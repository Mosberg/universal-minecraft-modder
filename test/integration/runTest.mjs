// Launches a real VS Code with the extension against a freshly scaffolded mod and runs suite.cjs inside it.
// Usage: npm run test:integration   (downloads VS Code into .vscode-test/ on first run)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runTests } from "@vscode/test-electron";
import { scaffold } from "../../scripts/lib/scaffold.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "umm-it-"));
const { dir } = scaffold({ modId: "it_mod", modName: "IT Mod", destination: workspace, includeCi: false });

// Optional: point Gradle at a JDK so the suite can run a real wrapper task.
const javaHome = process.env.UMM_IT_JAVA_HOME ?? process.env.JAVA_HOME;
fs.mkdirSync(path.join(dir, ".vscode"), { recursive: true });
fs.writeFileSync(
  path.join(dir, ".vscode", "settings.json"),
  JSON.stringify({ "umm.javaHome": javaHome ?? "", "umm.versions.checkOnStartup": false, "umm.terminal.panel": "dedicated" }, null, 2)
);

try {
  await runTests({
    version: process.env.UMM_IT_VSCODE ?? "stable",
    extensionDevelopmentPath: root,
    extensionTestsPath: path.join(root, "test", "integration", "suite.cjs"),
    launchArgs: [dir, "--disable-extensions", "--disable-workspace-trust", "--skip-welcome", "--skip-release-notes"],
    extensionTestsEnv: { UMM_IT_PROJECT: dir, UMM_IT_GRADLE: javaHome ? "1" : "0" }
  });
} catch (error) {
  console.error("Integration tests failed:", error);
  process.exitCode = 1;
} finally {
  fs.rmSync(workspace, { recursive: true, force: true });
}
