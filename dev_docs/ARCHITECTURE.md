# Architecture

![Engine](https://img.shields.io/badge/engine-scripts%2Flib-success?style=flat-square)
![Runtime](https://img.shields.io/badge/node-20%2B-339933?style=flat-square&logo=node.js&logoColor=white)
![Deps](https://img.shields.io/badge/runtime%20deps-0-brightgreen?style=flat-square)

Universal Minecraft Modder is **one engine with four front ends**. All behaviour lives in
[`scripts/lib/`](../scripts/lib), which is plain ESM with no dependencies. The VS Code extension, the CLI,
the MCP server and the agent plugin only wrap it, so they cannot drift apart.

```mermaid
flowchart TB
    subgraph engine["scripts/lib — engine (Node 20+, zero deps)"]
        P[project.mjs<br/>detect loaders, modules, tasks]
        VA[validate.mjs<br/>static health checks]
        VE[versions.mjs<br/>live toolchain resolution]
        S[scaffold.mjs<br/>template → new mod]
        L[logs.mjs<br/>latest.log, crash reports]
        C[catalog.mjs<br/>open-source catalog]
    end
    subgraph fronts["Front ends"]
        EXT[VS Code extension<br/>src/ + media/]
        CLI[umm CLI<br/>scripts/umm.mjs]
        MCP[MCP server<br/>scripts/mcp-server.mjs]
        PLG[Agent plugin<br/>skills · agents · commands]
    end
    EXT --> engine
    CLI --> engine
    MCP --> engine
    PLG -->|calls tools| MCP
    PLG -->|or runs| CLI
    S --> T[(templates/multi-loader)]
    VE --> NET[(Fabric meta · Modrinth · NeoForged/Forge mavens · Gradle)]
    C --> CAT[(data/catalog.json)]
```

## Components

| Component | Path | Responsibility |
| --- | --- | --- |
| Engine | [`scripts/lib/`](../scripts/lib) | Project detection, validation, versions, scaffolding, logs, catalog |
| VS Code extension | [`src/`](../src), [`media/`](../media) | Mod Studio webview, commands, tasks, diagnostics, status bar, MCP provider |
| CLI | [`scripts/umm.mjs`](../scripts/umm.mjs) | `info`, `validate`, `versions`, `outdated`, `update`, `new`, `refs` |
| MCP server | [`scripts/mcp-server.mjs`](../scripts/mcp-server.mjs) | Stdio JSON-RPC exposing the engine as 9 tools |
| Agent plugin | [`.claude-plugin/`](../.claude-plugin), [`skills/`](../skills), [`agents/`](../agents), [`commands/`](../commands) | Marketplace for Claude Code and Copilot |
| Template | [`templates/multi-loader/`](../templates/multi-loader) | Buildable Fabric + NeoForge project (`common` + ServiceLoader) |
| Docs automation | [`scripts/docs/`](../scripts/docs), [`scripts/update-docs.mjs`](../scripts/update-docs.mjs) | Generated docs, site, wiki and screenshots ([details](DOCS_AUTOMATION.md)) |

## Extension internals

```mermaid
sequenceDiagram
    participant U as User
    participant W as Mod Studio (webview)
    participant S as studio.ts
    participant C as controller.ts
    participant G as gradle.ts (VS Code task)
    participant E as engine (scripts/lib)
    U->>W: click "▶ Client" (Fabric)
    W->>S: postMessage {type: "run", purpose: "client", loader: "fabric"}
    S->>C: runPurpose("client", "fabric")
    C->>E: projects / loaderTasks → ":fabric:runClient"
    C->>G: createGradleTask(project, [":fabric:runClient"])
    G-->>U: terminal: .\gradlew.bat :fabric:runClient
    G-->>C: onDidEndTaskProcess(exitCode)
    C-->>W: state {running: []} (+ failure toast → logs / crash report)
```

- **Projects** (`projects.ts`): finds Gradle roots in the workspace, watches build files and
  descriptors, and tracks the active project.
- **Health** (`diagnostics.ts`): runs `validateProject` and publishes Problems-panel diagnostics,
  again on every save.
- **Versions** (`versions.ts`): wraps the engine's resolvers with a `globalState` cache. It falls back
  to stale data when offline.
- **Gradle** (`gradle.ts`): runs tasks through `cmd.exe` on Windows (as `.\gradlew.bat`, so it works
  when `NoDefaultCurrentDirectoryInExePath` is set) and through `sh ./gradlew` elsewhere.
- **MCP**: `vscode.lm.registerMcpServerDefinitionProvider` starts the stdio server with VS Code's own
  Node runtime (`ELECTRON_RUN_AS_NODE=1`).

## Template layout

```mermaid
flowchart LR
    GP[gradle.properties<br/>ids · versions] --> SET[settings.gradle<br/>plugin versions]
    COMMON[common/<br/>Constants · CommonClass · IPlatformHelper] -->|sources compiled into| FAB[fabric/<br/>ModInitializer · fabric.mod.json]
    COMMON -->|sources compiled into| NEO[neoforge/<br/>@Mod · neoforge.mods.toml]
    FAB -. META-INF/services .-> COMMON
    NEO -. META-INF/services .-> COMMON
```

## Quality gates

| Gate | Where | Catches |
| --- | --- | --- |
| `npm test` | CI `extension` job | Types, plugin manifests, Markdown lint, generated-docs drift, engine unit tests, bundle |
| `npm run test:integration` | CI `integration` job (xvfb) | Activation, commands, tasks, diagnostics, webview, a real Gradle run |
| Template build | CI `template` job | The scaffolded mod builds on Java 25 |
| `npm run docs:check` | CI `docs` workflow | Generated docs or the registry out of date |
