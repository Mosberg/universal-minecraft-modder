# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Planning docs generated from `data/backlog.json`**: [TODO.md](dev_docs/TODO.md), [MISSING.md](dev_docs/MISSING.md)
  (a gap analysis of everything the docs describe but the repository does not implement, grouped by source) and
  [PLAN.md](dev_docs/PLAN.md) (milestones 0.3 to 1.0). Each item cites the doc and section it comes from.
- **Docs automation**: `npm run docs:update | docs:check | docs:refresh | docs:screenshots | docs:site | docs:serve | docs:wiki`.
  - AUTO-marker generation for README tables (commands, settings, plugin contents, MCP tools), status banners
    and the stack table (from `data/versions.json`), and the dev_docs hub (from the `data/docs.json` registry).
  - `docs:check` in CI fails on drift or on unregistered docs.
- **Docs site (MkDocs Material) and wiki sync** through `.github/workflows/docs.yml`. The site has a light/dark
  theme, search, Mermaid diagrams, GitHub-style alerts and an interactive **Mod Directory** page (`docs-site/`).
- **Rendered Mod Studio screenshots** (`npm run docs:screenshots`) produced from the real webview code in headless
  Chrome or Edge.
- **Weekly `docs-refresh.yml`**: re-resolves Minecraft and toolchain versions, bumps the template defaults,
  re-verifies the catalog and opens a PR. It replaces `catalog.yml`.
- **Link checking** with lychee (`link-check.yml`, `lychee.toml`).
- **New docs**: [ARCHITECTURE.md](dev_docs/ARCHITECTURE.md) (Mermaid diagrams), [DOCS_AUTOMATION.md](dev_docs/DOCS_AUTOMATION.md),
  and an index for the [local-asset-generation](dev_docs/local-asset-generation/README.md) series.
- **Catalog**: 19 new verified entries and 4 new categories (rendering, launchers, mappings and decompilers,
  animation) from the OPENSOURCE V2–V4 drafts, plus a verification policy and an Awesome-style header.

### Changed

- The template now pins Fabric API 0.168.0+26.3.
- Asset-generation docs: renamed to kebab-case, the duplicated half of the guide removed, and the snippets fixed:
  - a `NameError` in the strip stacker;
  - unbounded ComfyUI polling and missing request timeouts;
  - links that were not clickable.
- Knowledge-base headings normalised; "Citerede værker" became "Works cited".

### Fixed

- Mod Studio: long button labels in the file grid overflowed their buttons (found by the screenshots).
- `scripts/mcp-server.mjs` can now be imported, to read its tool list, without starting the stdio loop.
- Eight broken links found by lychee:
  - wrong owners for HarmonyX and DevLogin;
  - a mistyped LIEF domain;
  - moved Oracle JFR and spark docs;
  - a citation number fused into a Microsoft URL;
  - changelog links pointing at release tags that do not exist.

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

[Unreleased]: https://github.com/Mosberg/universal-minecraft-modder/pull/3
[0.2.0]: https://github.com/Mosberg/universal-minecraft-modder/pull/1
[0.1.0]: https://github.com/Mosberg/universal-minecraft-modder/commit/6285e39
