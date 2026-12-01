# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-01

### Added

- **Agent plugin marketplace** at `.claude-plugin/marketplace.json` and `.claude-plugin/plugin.json`,
  for Claude Code and GitHub Copilot.
  - 8 skills: `minecraft-mod-development`, `multi-loader-scaffold`, `minecraft-toolchains`,
    `mixins-and-access`, `content-and-datagen`, `crash-debugging`, `mod-release` and
    `learn-from-open-source`.
  - 3 agents: `minecraft-mod-architect`, `minecraft-mod-reviewer` and `minecraft-crash-doctor`.
  - 5 commands: `/mc-new`, `/mc-validate`, `/mc-versions`, `/mc-crash` and `/mc-release-check`.
- **MCP server** (`scripts/mcp-server.mjs`, no dependencies) with 9 tools: `umm_project_info`,
  `umm_validate`, `umm_versions`, `umm_minecraft_versions`, `umm_outdated`, `umm_update_versions`,
  `umm_new_project`, `umm_logs` and `umm_references`. It is registered automatically for Copilot in VS Code.
- **`umm` CLI** with `info`, `validate`, `versions`, `minecraft`, `outdated`, `update`, `new` and `refs`.
- **Mod Studio** webview (sidebar and editor panel) with Home, Create, Versions, Health, Explore and
  AI & Docs tabs.
- **Extension features:**
  - Loader-aware run, debug, datagen and GameTest commands. Debug attaches the Java debugger through
    `--debug-jvm`.
  - Latest log and crash report commands, toolchain update checks, a status bar item and a
    getting-started walkthrough.
  - Keybindings (`Ctrl+Alt+M …`), JSON snippets, a `fabric.mod.json` schema, a `javac` problem matcher
    and about 20 settings.
- **Static validator** covering:
  - descriptors, entrypoints, mixin configs and classes, and access wideners;
  - mod-id consistency, `@Mod` ids, Java and Gradle requirements and 26.x Loom rules;
  - committed secrets and `.gitignore` hygiene.
- **Open-source catalog**: about 80 verified repositories in `data/catalog.json`, with
  `dev_docs/OPENSOURCE.md` generated from it, a monthly refresh workflow and a CI drift check.
- `CONTRIBUTING.md`, `SECURITY.md`, Dependabot config and a dev `launch.json`.
- `dev_docs/TESTING.md` (a testing guide covering the toolkit, mods from cheapest to most expensive, and
  Baritone + LM Studio + RL playtesting) and `dev_docs/BLUEPRINT.md` (a verified implementation design).
- **Integration tests in real VS Code** (`npm run test:integration`, `@vscode/test-electron`). They cover
  activation, every contributed command, the task provider, validation diagnostics, the Mod Studio
  webview and a real Gradle wrapper run. CI runs them under xvfb.

### Changed

- **Template**, verified to build on Minecraft 26.3:
  - Rebuilt for unobfuscated 26.x: `net.fabricmc.fabric-loom` without mappings, and NeoForge ModDevGradle runs.
  - Adds a Gradle 9.9.3 wrapper, the foojay toolchain resolver, a `common` module with a ServiceLoader
    platform bridge, metadata expanded from `gradle.properties`, and CI.
- Gradle commands run as VS Code tasks through the project wrapper, using `cmd.exe` on Windows and
  `sh` elsewhere. They no longer break in PowerShell terminals.
- Root CI now tests and packages the extension, then scaffolds and builds a mod with Java 25.
- Docs were reorganised:
  - `dev_docs/ROADMAP.md` is now a real roadmap; the research article moved to the knowledge base.
  - `COMPONENTS.md` has a proper heading hierarchy and an updated stack table.
  - The research docs gained dated status banners, and their links were fixed so they are clickable.

### Fixed

- "Failed to add marketplace: File not found: marketplace.json" when adding the repository as a
  plugin marketplace.
- Skills now use the required `skills/<name>/SKILL.md` layout.
- Gradle tasks failed on Windows with `'gradlew.bat' is not recognized` when
  `NoDefaultCurrentDirectoryInExePath` is set. The wrapper is now invoked as `.gradlew.bat`. The
  integration tests found this.
- The template's configuration-cache violation (a `rootProject` reference at execution time).

### Removed

- Committed Gradle build output in `templates/multi-loader`, the root `plugin.json` and `skills/SKILL.md`.

## [0.1.0] - 2026-12-01

### Added

- First version: commands for scaffolding, build, run, datagen, tests and validation, the multi-loader
  template, Java snippets, the AI workflow guide and a VS Code profile.

[Unreleased]: https://github.com/Mosberg/universal-minecraft-modder/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/Mosberg/universal-minecraft-modder/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Mosberg/universal-minecraft-modder/releases/tag/v0.1.0
