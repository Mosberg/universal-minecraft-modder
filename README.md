# Universal Minecraft Modder

[![CI](https://github.com/Mosberg/universal-minecraft-modder/actions/workflows/build.yml/badge.svg)](https://github.com/Mosberg/universal-minecraft-modder/actions/workflows/build.yml)
![Minecraft 26.3](https://img.shields.io/badge/Minecraft-26.3-62B47A)
![Java 25](https://img.shields.io/badge/Java-25-E76F00)
![License MIT](https://img.shields.io/badge/license-MIT-blue)

A Minecraft Java Edition modding toolkit for Fabric, NeoForge and Forge. It ships in three forms that
share one engine:

| Part | What you get |
| --- | --- |
| **VS Code extension** | **Mod Studio**, a new-project wizard, one-click run and debug per loader, live toolchain versions, health checks in the Problems panel, logs and crash reports, an open-source explorer, snippets and a walkthrough |
| **Agent plugin pack** | 8 skills, 3 agents, 5 slash commands and an MCP server for **Claude Code** and **GitHub Copilot** |
| **CLI and MCP server** | `node scripts/umm.mjs …` and `node scripts/mcp-server.mjs`, dependency-free Node 20+ |

The bundled multi-loader template is **verified to build on Minecraft 26.3** (as of 2026-12-01) with
Gradle 9.9.3, Fabric Loom 1.19.6, Fabric API 0.167.0, NeoForge 26.3.0.118 with ModDevGradle 2.0.149,
and Java 25.

**Contents:** [Agent plugin](#install-the-agent-plugin) · [VS Code extension](#vs-code-extension) ·
[CLI](#cli) · [Open-source catalog](#open-source-catalog) · [Docs](#documentation) ·
[Development](#development)

## Install the agent plugin

This repository is a plugin marketplace. The manifest is
[`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json).

```text
# Claude Code
/plugin marketplace add Mosberg/universal-minecraft-modder
/plugin install universal-minecraft-modder@universal-minecraft-modder

# GitHub Copilot CLI
copilot plugin marketplace add Mosberg/universal-minecraft-modder
copilot plugin install universal-minecraft-modder@universal-minecraft-modder
```

| Type | Contents |
| --- | --- |
| Skills | `minecraft-mod-development`, `multi-loader-scaffold`, `minecraft-toolchains`, `mixins-and-access`, `content-and-datagen`, `crash-debugging`, `mod-release`, `learn-from-open-source` |
| Agents | `minecraft-mod-architect`, `minecraft-mod-reviewer`, `minecraft-crash-doctor` |
| Commands | `/mc-new`, `/mc-validate`, `/mc-versions`, `/mc-crash`, `/mc-release-check` |
| MCP tools | `umm_project_info`, `umm_validate`, `umm_versions`, `umm_minecraft_versions`, `umm_outdated`, `umm_update_versions`, `umm_new_project`, `umm_logs`, `umm_references` |

## VS Code extension

Open **Mod Studio** from the activity bar, or press `Ctrl+Alt+M S`.

| Tab | Features |
| --- | --- |
| **Home** | Project card (mod id; Minecraft, Java and Gradle versions, with a warning when Java is too old), running tasks with Stop, Build, Clean, Check, Run task, Refresh dependencies and Stop daemons. Per-loader **Client / Debug / Server / Datagen / GameTest** buttons. Links to the latest log, the crash report, the built jars and the descriptors. |
| **Create** | Wizard: name → id, package and class names. Minecraft version (snapshots optional), Fabric and/or NeoForge, license, CI and git, with a preview of the live-resolved versions. |
| **Versions** | Pinned versus latest Gradle, Loom, Fabric Loader/API, ModDevGradle/NeoForge and Forge/ForgeGradle, with apply-selected updates |
| **Health** | Static checks with click-through to the file and line, also shown in the Problems panel |
| **Explore** | Search the verified open-source catalog by keyword, category, loader and status |
| **AI & Docs** | Plugin install snippets, the MCP config, skills, the knowledge base and loader docs |

The status bar shows `MC 26.3 · Fabric+NeoForge` with the project's health and any running task.

### Commands (category "Minecraft")

| Command | Keys |
| --- | --- |
| Open Mod Studio | `Ctrl+Alt+M S` |
| New Mod Project… | |
| Build | `Ctrl+Alt+M B` |
| Clean | |
| Run Gradle Task… (with recents) | |
| Refresh Dependencies | |
| Stop Gradle Daemons | |
| Run Client | `Ctrl+Alt+M C` |
| Run Server | |
| Debug Client (`--debug-jvm` + Java debugger attach) | `Ctrl+Alt+M D` |
| Debug Server | |
| Run Data Generation | |
| Run Game Tests | |
| Validate Project | `Ctrl+Alt+M V` |
| Check for Toolchain Updates | |
| Open Latest Run Log | |
| Open Latest Crash Report | |
| Reveal Built Jars | |
| Select Active Project… (multi-root) | |
| Explore Open-Source Mods… | |
| Open Knowledge Base… | |
| Open AI Workflow Guide | |
| Install Agent Plugin… | |

Gradle runs through the project's own wrapper as VS Code tasks. They use `cmd.exe` on Windows and
`sh` elsewhere, so they don't depend on your terminal shell. `javac` errors appear in Problems. The
`umm` task type works in `tasks.json`:

```json
{ "type": "umm", "task": ":fabric:runClient", "label": "Fabric client" }
```

### Settings

| Setting | Purpose |
| --- | --- |
| `umm.javaHome` | JDK for Gradle |
| `umm.runLoader` | Loader to use without asking: `ask`, `fabric`, `neoforge`, `forge` or `quilt` |
| `umm.gradle.configurationCache` | `auto`, `on` or `off` |
| `umm.gradle.offline`, `umm.gradle.stacktrace`, `umm.gradle.extraArgs` | Extra Gradle flags |
| `umm.gradle.taskOverrides` | e.g. `{ "fabric.data": "runDatagen" }` |
| `umm.terminal.panel`, `umm.terminal.clear` | Task terminal behaviour |
| `umm.debug.port` | JDWP port, default 5005 |
| `umm.validation.enabled`, `umm.validation.onSave` | Health checks in Problems |
| `umm.versions.checkOnStartup`, `umm.versions.cacheHours` | Update notifications |
| `umm.newProject.*` | Wizard defaults: Minecraft version, loaders, group, author, license, location, CI, git, open mode |
| `umm.statusBar.enabled`, `umm.mcp.enabled` | Status bar item and the MCP server registered for Copilot |

## CLI

```sh
node scripts/umm.mjs info [dir]                    # loaders, modules, task paths, versions
node scripts/umm.mjs validate [dir] [--json]       # exit 1 on errors
node scripts/umm.mjs versions --mc 26.3            # latest toolchain for a Minecraft version
node scripts/umm.mjs outdated [dir]                # pinned vs latest
node scripts/umm.mjs update [dir] [--only gradle,neoforge]
node scripts/umm.mjs new my_mod --dest ~/mods --name "My Mod" --group com.example --loaders fabric,neoforge --mc 26.3
node scripts/umm.mjs refs multiblock --loader neoforge   # open-source mods to learn from
```

For Minecraft versions before 26.1, `new` switches Fabric to `net.fabricmc.fabric-loom-remap` with
Mojang mappings and uses Java 21 or 17.

## Open-source catalog

[`dev_docs/OPENSOURCE.md`](dev_docs/OPENSOURCE.md) lists about 80 open-source mods, loaders, build
tools and resources. Each has a verified license, star count, last push, status (active, stale,
archived or superseded) and **what it is worth studying for**. It is generated from
[`data/catalog.json`](data/catalog.json) and refreshed monthly by CI. You can search it with
`umm refs`, the `umm_references` MCP tool and the Mod Studio **Explore** tab. Always check a project's
license before reusing its code.

## Documentation

| Doc | Purpose |
| --- | --- |
| [workflows/minecraft-mod-workflow.md](workflows/minecraft-mod-workflow.md) | The recon → plan → implement → verify → publish loop |
| [skills/](skills) | Agent-facing guidance, kept current |
| [dev_docs/TESTING.md](dev_docs/TESTING.md) | Testing guide for the toolkit and for mods, including automated playtesting |
| [dev_docs/](dev_docs/README.md) | Component inventory, roadmap, open-source catalog and knowledge base |
| [CHANGELOG.md](CHANGELOG.md) | Release notes |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Repository layout, scripts and conventions |
| [SECURITY.md](SECURITY.md) | How to report vulnerabilities |
| [PROFILE.md](PROFILE.md) | The recommended VS Code profile |

## Development

```sh
npm ci
npm test                  # typecheck, plugin lint, catalog doc check, unit tests, bundle
npm run test:integration  # real VS Code: activation, tasks, diagnostics, webview, Gradle
npm run watch             # esbuild watch
npm run catalog:refresh   # re-verify the catalog (set GITHUB_TOKEN)
npm run package           # VSIX
```

Press `F5` and pick **Run Extension (template workspace)** to try Mod Studio against the template. See
[CONTRIBUTING.md](CONTRIBUTING.md) for more.

## Scope

This toolkit is for legitimate mod development on game installations you own and for private or
single-player testing. It does not provide anti-cheat or DRM bypasses or multiplayer cheats, and it
does not distribute decompiled or proprietary Minecraft code or assets.

## VS Code profile

[Universal-Minecraft-Modder.code-profile](Universal-Minecraft-Modder.code-profile) bundles the
recommended extensions and settings. Run `scripts\install-profile.ps1`, then use
**Profiles: Import Profile…**. See [PROFILE.md](PROFILE.md).

## License

[MIT](LICENSE)
