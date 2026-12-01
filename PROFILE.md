# Universal-Minecraft-Modder Profile

## Purpose

This profile is optimized for Minecraft Java Edition mod development across Fabric, NeoForge, and multi-loader Gradle projects. It emphasizes:

- Java and Gradle language intelligence
- Debugging and GameTest workflows
- Git/GitHub review and Actions
- Data and asset file editing
- Markdown, YAML, TOML, JSON, CSV, and hex tooling
- GitHub Copilot and MCP-assisted automation
- Reproducible formatting and diagnostics

## Core Extension Commands

Open commands with `Ctrl+Shift+P` and type the extension name.

| Extension | Useful commands |
| --- | --- |
| Universal Minecraft Modder | Open Mod Studio, New Mod Project, Build, Run/Debug Client, Run Server, Data Generation, Game Tests, Validate, Check for Toolchain Updates, Explore Open-Source Mods, Open Latest Log/Crash Report, Install Agent Plugin |
| Language Support for Java | Java: Clean Java Language Server Workspace, Java: Open Java Projects, Java: Import Java Projects, Java: Update Project Configuration |
| Debugger for Java | Java: Run Java, Java: Debug Java, Java: Add Configuration, Java: Attach to Port |
| Test Runner for Java | Java: Run Tests, Java: Debug Tests, Java: Refresh Explorer |
| Gradle for Java | Gradle: Refresh, Gradle: Run Task, Gradle: Stop Daemon |
| Minecraft Workbench | Create/Import project, detect Java, run Gradle tasks, launch game, manage instances and backups |
| Dukehoff MCP for Java | Java MCP tools for usages, implementations, refactoring, and compiler diagnostics |
| GitHub Copilot | Open Chat, Start/Continue Agent, Start Inline Chat, Configure Models |
| GitHub Actions | Refresh, Open Workflow, View Run, Re-run/Cancel jobs |
| GitLens | Open Line History, File History, Repository View, Compare References |
| Git Graph | View Repository, View Commit, Compare Branches |
| Error Lens | Toggle Error Lens, Enable/Disable in Workspace |
| Todo Tree | Refresh, Reveal in Explorer, Export, Scan Workspace |
| Prettier | Format Document, Format Selection, Create/Edit Prettier Configuration |
| YAML | Validate, Format Document, Reload Schemas |
| Even Better TOML | Format Document, Restart/Reload, Validate |
| Markdown All in One | Toggle Bold, Toggle Italic, Toggle Table of Contents, Format Table |
| Markdown Mermaid | Preview Mermaid diagram |
| Rainbow CSV | Align, Shrink, Validate, Query, and convert CSV/TSV |
| Hex Editor | Open with Hex Editor, Go To Offset, Switch Endianness |
| PowerShell | Restart Session, Run Selection, Run in Console, Open PSIC |
| WSL | Reopen in WSL, Open Folder in WSL, Reconnect |
| Python/Pylance | Select Interpreter, Restart Language Server, Go to Definition, Organize Imports |
| Docker | Build, Run, Compose Up/Down, Attach Shell |
| REST Client | Send Request, Cancel Request, Generate Code Snippet |

## Machine-specific Policy

Machine paths and secrets are intentionally excluded. Set these locally when needed:

- `umm.javaHome`
- `java.jdt.ls.java.home`
- Font availability
- Gradle/Java runtime paths
- MCP credentials and environment variables
- Theme preferences

## Import

Run `scripts\install-profile.ps1`, then use **Profiles: Import Profile...** and select `Universal-Minecraft-Modder.code-profile`.
