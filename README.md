# Universal Minecraft Modder

A Minecraft Java Edition modding toolkit for Fabric, NeoForge and Forge. It ships in three forms
that share one engine:

| Part | What you get |
| --- | --- |
| **VS Code extension** | **Mod Studio** webview, a new-project wizard, one-click run and debug per loader, live toolchain versions, health checks in the Problems panel, log and crash access, a status bar item, snippets and a walkthrough |
| **Agent plugin pack** | 7 skills, 3 agents, 5 slash commands and an MCP server for **Claude Code** and **GitHub Copilot** |
| **CLI and MCP server** | `node scripts/umm.mjs …` and `node scripts/mcp-server.mjs`, dependency-free Node 20+ |

The bundled multi-loader template has been verified to build on **Minecraft 26.3** (Gradle 9.9.3,
Fabric Loom 1.19.6, Fabric API 0.167.0, NeoForge 26.3.0.118 with ModDevGradle 2.0.149, Java 25).

## Install the agent plugin

This repository is a plugin marketplace. The manifest is in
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
| Skills | `minecraft-mod-development`, `multi-loader-scaffold`, `minecraft-toolchains`, `mixins-and-access`, `content-and-datagen`, `crash-debugging`, `mod-release` |
| Agents | `minecraft-mod-architect`, `minecraft-mod-reviewer`, `minecraft-crash-doctor` |
| Commands | `/mc-new`, `/mc-validate`, `/mc-versions`, `/mc-crash`, `/mc-release-check` |
| MCP tools | `umm_project_info`, `umm_validate`, `umm_versions`, `umm_minecraft_versions`, `umm_outdated`, `umm_update_versions`, `umm_new_project`, `umm_logs` |

## VS Code extension

Open **Mod Studio** from the activity bar, or press `Ctrl+Alt+M S`.

- **Home**: project card (mod id, Minecraft, Java and Gradle versions, with a warning when Java is
  too old), running tasks with Stop buttons, Build, Clean, Check, Run task, Refresh dependencies and
  Stop daemons, and per-loader **Client / Debug / Server / Datagen / GameTest** buttons. It also links
  to the latest log, the crash report, the built jars and the descriptors.
- **Create**: new-project wizard. The mod id, package and class names follow the mod name. You can
  pick the Minecraft version (snapshots optional), Fabric and/or NeoForge, the license, CI and
  git init, and preview the live-resolved versions.
- **Versions**: pinned and latest versions of Gradle, Loom, Fabric Loader, Fabric API, ModDevGradle,
  NeoForge, Forge and ForgeGradle. You can apply the selected updates in one click.
- **Health**: static checks with click-through to the exact file and line:
  - descriptors, entrypoints, mixin configs and classes, and access wideners
  - mod-id consistency across loaders
  - Java version for the Minecraft version, and the Gradle wrapper
  - 26.x Loom rules
  - committed tokens
- **AI & Docs**: plugin install snippets, the MCP config, skills, the knowledge base and loader docs.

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
| Open Knowledge Base… | |
| Open AI Workflow Guide | |
| Install Agent Plugin… | |

Gradle runs through the project's wrapper as VS Code tasks. They use `cmd.exe` on Windows and `sh`
elsewhere, so they don't depend on your terminal shell. `javac` errors appear in Problems. The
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
| `umm.newProject.*` | Defaults for the wizard: Minecraft version, loaders, group, author, license, location, CI, git, open mode |
| `umm.statusBar.enabled`, `umm.mcp.enabled` | Status bar item and the MCP server registered for Copilot |

## CLI

```sh
node scripts/umm.mjs info [dir]                    # loaders, modules, task paths, versions
node scripts/umm.mjs validate [dir] [--json]       # exit 1 on errors
node scripts/umm.mjs versions --mc 26.3            # latest toolchain for a Minecraft version
node scripts/umm.mjs outdated [dir]                # pinned vs latest
node scripts/umm.mjs update [dir] [--only gradle,neoforge]
node scripts/umm.mjs new my_mod --dest ~/mods --name "My Mod" --group com.example --loaders fabric,neoforge --mc 26.3
```

For Minecraft versions before 26.1, `new` switches Fabric to `net.fabricmc.fabric-loom-remap` with
Mojang mappings and uses Java 21 or 17.

## Development

```sh
npm install
npm test          # typecheck + plugin manifest lint + engine tests + bundle
npm run watch     # esbuild watch
npm run package   # VSIX
```

Press `F5` and choose **Run Extension (template workspace)** to try Mod Studio against the template.

## Scope

This toolkit is for legitimate mod development on game installations you own and for private or
single-player testing. It does not provide anti-cheat or DRM bypasses or multiplayer cheats, and it
does not distribute decompiled or proprietary Minecraft code or assets.

## VS Code profile

[Universal-Minecraft-Modder.code-profile](Universal-Minecraft-Modder.code-profile) bundles the
recommended extensions and settings. Run `scripts\install-profile.ps1`, then use
**Profiles: Import Profile…**. See [PROFILE.md](PROFILE.md).
