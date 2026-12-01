import * as vscode from "vscode";
import { validateProject } from "../scripts/lib/validate.mjs";
import type { Project } from "./projects";

export type ValidationResult = ReturnType<typeof validateProject>;
export type Issue = ValidationResult["issues"][number];

const SEVERITY: Record<string, vscode.DiagnosticSeverity> = {
  error: vscode.DiagnosticSeverity.Error,
  warning: vscode.DiagnosticSeverity.Warning,
  info: vscode.DiagnosticSeverity.Information
};

/** Runs the static validator and mirrors results into the Problems panel. */
export class HealthService implements vscode.Disposable {
  private readonly collection = vscode.languages.createDiagnosticCollection("minecraft");
  private readonly results = new Map<string, ValidationResult>();
  private readonly emitter = new vscode.EventEmitter<string>();
  readonly onDidValidate = this.emitter.event;

  get(root: string): ValidationResult | undefined {
    return this.results.get(root);
  }

  validate(project: Project, publish = true): ValidationResult {
    const result = validateProject(project.root);
    this.results.set(project.root, result);
    if (publish) this.publish(project, result);
    this.emitter.fire(project.root);
    return result;
  }

  private publish(project: Project, result: ValidationResult): void {
    // Clear everything this project reported before.
    this.collection.forEach(uri => {
      if (uri.fsPath.startsWith(project.root)) this.collection.delete(uri);
    });
    const fallback = project.propertiesFile ?? project.settingsFile ?? project.buildFile;
    const byFile = new Map<string, vscode.Diagnostic[]>();
    for (const issue of result.issues) {
      const file = issue.file ?? fallback;
      if (!file) continue;
      const line = Math.max(0, (issue.line ?? 1) - 1);
      const diagnostic = new vscode.Diagnostic(new vscode.Range(line, 0, line, 1000), issue.message, SEVERITY[issue.severity]);
      diagnostic.source = "Minecraft Modder";
      diagnostic.code = issue.code;
      byFile.set(file, [...(byFile.get(file) ?? []), diagnostic]);
    }
    for (const [file, diagnostics] of byFile) this.collection.set(vscode.Uri.file(file), diagnostics);
  }

  clear(): void {
    this.collection.clear();
    this.results.clear();
  }

  dispose(): void {
    this.collection.dispose();
    this.emitter.dispose();
  }
}
