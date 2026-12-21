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

<!-- AUTO:verified -->
The bundled multi-loader template targets **Minecraft 26.4.1** (verified 2026-12-21) with Gradle 9.9.4, Fabric Loom 1.20.2, Fabric API 0.170.0+26.4.1, NeoForge 26.4.1.4-beta with ModDevGradle 2.0.151, and Java 25. `umm new` resolves the newest versions live.
<!-- /AUTO:verified -->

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

<!-- AUTO:plugin -->
| Type | Name | What it does |
| --- | --- | --- |
| Skill | [`content-and-datagen`](skills/content-and-datagen/SKILL.md) | Add Minecraft content (items, blocks, block entities, creative tabs, recipes, tags, loot tables, models, translations, sounds) on Fabric and NeoForge, generate the JSON with data generation, and verify it with GameTests. Use when adding or changing game content. |
| Skill | [`crash-debugging`](skills/crash-debugging/SKILL.md) | Diagnose Minecraft mod build failures, launch crashes and runtime errors from Gradle output, latest.log and crash-reports. Use when a dev client or server crashes, a mod fails to load, a mixin fails to apply or a Gradle build fails. |
| Skill | [`learn-from-open-source`](skills/learn-from-open-source/SKILL.md) | Find and read open-source Minecraft mods that already solve a problem (multiblocks, kinetic networks, NPC AI, worldgen, networking, recipe viewers, multi-loader layout, mixins) before designing your own, while respecting their licenses. Use when the user asks "how do other mods do X", wants a reference implementation, or a feature resembles a well-known mod. |
| Skill | [`minecraft-mod-development`](skills/minecraft-mod-development/SKILL.md) | Plan, implement and verify Minecraft Java Edition mods on Fabric, NeoForge and Forge (single- or multi-loader Gradle projects). Use for any Minecraft modding task such as adding items, blocks, entities, mechanics, mixins, networking, data generation or GameTests, porting between versions or loaders, or fixing a mod build. |
| Skill | [`minecraft-toolchains`](skills/minecraft-toolchains/SKILL.md) | Minecraft version eras, Java requirements, Gradle plugins (Fabric Loom, NeoForge ModDevGradle, ForgeGradle) and how to upgrade or port a mod between Minecraft versions, including the 26.1 unobfuscation migration. Use when changing versions, fixing Gradle/Loom/MDG errors, or porting. |
| Skill | [`mixins-and-access`](skills/mixins-and-access/SKILL.md) | Write, register and debug Mixins (SpongePowered Mixin + MixinExtras), access wideners and access transformers for Fabric, NeoForge and Forge. Use when a change needs to hook or modify vanilla code that has no loader event or API. |
| Skill | [`mod-release`](skills/mod-release/SKILL.md) | Prepare and publish a Minecraft mod release to Modrinth, CurseForge and GitHub, covering versioning, changelog, license, metadata, jar checks and CI publishing. Use when the user wants to release, publish, ship or tag a mod version. |
| Skill | [`multi-loader-scaffold`](skills/multi-loader-scaffold/SKILL.md) | Create a new buildable Minecraft mod project (Fabric + NeoForge multi-loader, or a single loader) with live-resolved toolchain versions. Use when the user wants to start, bootstrap or template a new Minecraft mod. |
| Agent | [`minecraft-crash-doctor`](agents/minecraft-crash-doctor.agent.md) | Finds the root cause of Minecraft mod crashes, failed launches and Gradle build failures from logs and crash reports, then proposes and verifies a fix. Use when a dev client or server crashes, a mod does not load, or a build fails. |
| Agent | [`minecraft-mod-architect`](agents/minecraft-mod-architect.agent.md) | Designs Minecraft mod features across Fabric, NeoForge and Forge before code is written. It picks events versus mixins, decides the split between common and loader code, lists registries, assets and data, and plans tests. Use for "how should I build X in my mod" or before any multi-file feature. |
| Agent | [`minecraft-mod-reviewer`](agents/minecraft-mod-reviewer.agent.md) | Reviews Minecraft mod changes for loader leakage, client/server side bugs, fragile mixins, registry misuse, descriptor drift and release hygiene. Use after implementing a feature or before a release or pull request. |
| Command | [`/mc-crash`](commands/mc-crash.md) | Diagnose the latest Minecraft dev-run crash or build failure |
| Command | [`/mc-new`](commands/mc-new.md) | Scaffold a new multi-loader Minecraft mod (Fabric + NeoForge) with live-resolved versions |
| Command | [`/mc-release-check`](commands/mc-release-check.md) | Run the pre-release checklist for a Minecraft mod (no publishing) |
| Command | [`/mc-validate`](commands/mc-validate.md) | Validate the current Minecraft mod project and fix what is safe to fix |
| Command | [`/mc-versions`](commands/mc-versions.md) | Show the latest loader and Gradle versions for a Minecraft version, or update the current project |
<!-- /AUTO:plugin -->

### MCP tools

<!-- AUTO:mcp-tools -->
| Tool | Description |
| --- | --- |
| `umm_project_info` | Describe a Minecraft mod project: loaders, modules, Gradle task paths, mod id, Minecraft/Java/Gradle versions. |
| `umm_validate` | Static health check of a mod project (descriptors, entrypoints, mixin configs, mod id consistency, Java/Gradle requirements, 26.x Loom rules, leaked secrets). Run after editing build files or descriptors. |
| `umm_publish_check` | Release hygiene scanner: rejects tracked game artifacts, credential leaks and built jars containing vanilla classes or unresolved placeholders. |
| `umm_minecraft_versions` | List Minecraft versions (newest first). |
| `umm_versions` | Resolve the newest Gradle, Fabric Loom/Loader/API, NeoForge + ModDevGradle and Forge versions for a Minecraft version from the official endpoints. Use this instead of guessing version numbers. |
| `umm_outdated` | Compare the project's pinned toolchain versions with the latest ones for its Minecraft version. |
| `umm_update_versions` | Write the latest versions into gradle.properties and the Gradle wrapper. Defaults to every outdated component. |
| `umm_new_project` | Scaffold a buildable multi-loader (Fabric + NeoForge) mod with a common module, ServiceLoader platform bridge, Gradle wrapper, CI and live-resolved versions. |
| `umm_references` | Search a verified catalog of open-source Minecraft mods, loaders and tools to learn implementation patterns from (e.g. 'multiblock', 'networking', 'worldgen', 'kinetic', 'multi-loader'). Returns repo links, license, loaders, status and what each repo is worth studying for. Check the license before reusing code. |
| `umm_logs` | Read the newest dev-run latest.log tail and summarize the newest crash report (description, suspected mods, exception). Use after a client/server run fails. |
| `umm_add_dependency` | Add an optional mod dependency to Fabric and NeoForge descriptors. |
<!-- /AUTO:mcp-tools -->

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

### Commands

<!-- AUTO:commands -->
| Command (category "Minecraft") | ID | Keys |
| --- | --- | --- |
| Open Mod Studio | `umm.openStudio` | `Ctrl+Alt+m s` |
| New Mod Project… | `umm.newProject` | - |
| Build | `umm.build` | `Ctrl+Alt+m b` |
| Clean | `umm.clean` | - |
| Run Client | `umm.runClient` | `Ctrl+Alt+m c` |
| Run Server | `umm.runServer` | - |
| Profile Client (JFR) | `umm.profileClient` | - |
| Debug Client | `umm.debugClient` | `Ctrl+Alt+m d` |
| Debug Server | `umm.debugServer` | - |
| Run Data Generation | `umm.generateData` | - |
| Run Game Tests | `umm.runTests` | - |
| Run Gradle Task… | `umm.runTask` | - |
| Refresh Dependencies | `umm.refreshDependencies` | - |
| Stop Gradle Daemons | `umm.stopDaemons` | - |
| Validate Project | `umm.validate` | `Ctrl+Alt+m v` |
| Publish Check | `umm.publishCheck` | - |
| Check for Toolchain Updates | `umm.checkUpdates` | - |
| Select Active Project… | `umm.selectProject` | - |
| Open Latest Run Log | `umm.openLatestLog` | - |
| Open Latest Crash Report | `umm.openCrashReport` | - |
| Reveal Built Jars | `umm.openBuildOutput` | - |
| Open AI Workflow Guide | `umm.openWorkflow` | - |
| Explore Open-Source Mods… | `umm.exploreOpenSource` | - |
| Open Knowledge Base… | `umm.openKnowledgeBase` | - |
| Install Agent Plugin (Claude Code / Copilot)… | `umm.installAgentPlugin` | - |
| Refresh Projects | `umm.refresh` | - |
| Settings | `umm.openSettings` | - |
<!-- /AUTO:commands -->

Gradle runs through the project's own wrapper as VS Code tasks. They use `cmd.exe` on Windows and
`sh` elsewhere, so they don't depend on your terminal shell. `javac` errors appear in Problems. The
`umm` task type works in `tasks.json`:

```json
{ "type": "umm", "task": ":fabric:runClient", "label": "Fabric client" }
```

### Settings

<!-- AUTO:settings -->
| Setting | Group | Default | Description |
| --- | --- | --- | --- |
| `umm.javaHome` | General | `""` | JDK used to run Gradle (`JAVA_HOME`). Leave empty to use the environment. Minecraft 26.x needs Java 25, 1.20.5 to 1.21.11 need Java 21. |
| `umm.runLoader` | General | `"ask"` | Loader used by **Run Client/Server**, **Data Generation** and **Game Tests** in multi-loader projects. `ask` shows a picker with the last choice first. |
| `umm.statusBar.enabled` | General | `true` | Show the Minecraft project status bar item (version, loaders, health, running task). |
| `umm.mcp.enabled` | General | `true` | Register the **Minecraft Modder MCP server** with VS Code so Copilot agent mode can call `umm_validate`, `umm_versions`, `umm_logs`, `umm_new_project` and other tools. |
| `umm.gradle.configurationCache` | Gradle | `"auto"` | Gradle configuration cache flag. |
| `umm.gradle.offline` | Gradle | `false` | Pass --offline to Gradle. |
| `umm.gradle.stacktrace` | Gradle | `false` | Pass --stacktrace to Gradle. |
| `umm.gradle.extraArgs` | Gradle | `[]` | Extra arguments appended to every Gradle invocation (e.g. --warning-mode=all). |
| `umm.gradle.taskOverrides` | Gradle | `{}` | Override detected task names per loader and action, e.g. `{ "fabric.data": "runDatagen", "neoforge.gametest": "runGameTestServer" }`. Actions: `client`, `server`, `data`, `gametest`. |
| `umm.terminal.panel` | Gradle | `"dedicated"` | Terminal panel used for Gradle tasks. |
| `umm.terminal.clear` | Gradle | `true` | Clear the task terminal before each run. |
| `umm.debug.port` | Gradle | `5005` | JDWP port used by Gradle --debug-jvm for Debug Client/Server. |
| `umm.validation.enabled` | Validation and Versions | `true` | Show project health problems in the Problems panel. |
| `umm.validation.onSave` | Validation and Versions | `true` | Re-validate when build files, descriptors or mixin configs are saved. |
| `umm.versions.checkOnStartup` | Validation and Versions | `true` | Check for newer Gradle/Loom/Fabric/NeoForge/Forge versions on startup and notify when updates exist. |
| `umm.versions.cacheHours` | Validation and Versions | `6` | How long resolved versions are cached. |
| `umm.newProject.minecraftVersion` | New Project | `""` | Default Minecraft version for new projects. Empty = newest stable release. |
| `umm.newProject.loaders` | New Project | `["fabric","neoforge"]` | Default loaders for new projects. |
| `umm.newProject.group` | New Project | `"com.example"` | Default base Java package (the mod id is appended). |
| `umm.newProject.author` | New Project | `""` | Default author for new projects. |
| `umm.newProject.license` | New Project | `"MIT"` | Default license for new projects. |
| `umm.newProject.defaultLocation` | New Project | `""` | Default parent folder for new projects. |
| `umm.newProject.includeGithubActions` | New Project | `true` | Add a GitHub Actions build workflow to new projects. |
| `umm.newProject.initGit` | New Project | `true` | Run git init in new projects (when git is available). |
| `umm.newProject.openIn` | New Project | `"ask"` | How to open a newly created project. |
<!-- /AUTO:settings -->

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
| [dev_docs/](dev_docs/README.md) | Developer docs hub: architecture, components, catalog, knowledge base |
| [dev_docs/PLAN.md](dev_docs/PLAN.md) · [TODO.md](dev_docs/TODO.md) · [MISSING.md](dev_docs/MISSING.md) | Plan, checklist and gap analysis (generated from `data/backlog.json`) |
| [Documentation site](https://mosberg.github.io/universal-minecraft-modder/) · [Wiki](https://github.com/Mosberg/universal-minecraft-modder/wiki) | The same docs as a searchable site and a GitHub wiki |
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
