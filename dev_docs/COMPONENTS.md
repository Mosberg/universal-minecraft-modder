# Component Inventory: Minecraft Java Mod Development (2026)

Required, recommended and optional components for building Minecraft Java mods with this toolkit. Each entry covers purpose, installation, version requirements, alternatives and priority.

> **Status, verified 2026-12-01.** Current stable toolchain for Minecraft **26.3**, the latest release; 26.4 is in
> pre-release: Java 25, Gradle 9.9.3, Fabric Loom 1.19.6 (`net.fabricmc.fabric-loom`), Fabric Loader 0.20.1,
> Fabric API 0.167.0+26.3, NeoForge 26.3.0.118 with ModDevGradle 2.0.149, Forge 66.1.9 with ForgeGradle 7.0.41.
> Versions in the text below are minimums or were correct when it was researched. For live values, run
> `node scripts/umm.mjs versions --mc 26.3` or use Mod Studio's **Versions** tab. "`um`" commands refer to the
> separate [rehan-remade/universal-modder](https://github.com/rehan-remade/universal-modder) CLI. This
> repository's equivalents are `umm validate` (including the secret scan), `umm versions` and `umm new`.

## Required

### 1. Minecraft: Java Edition (Client & Server Base)

- **Name:** Minecraft: Java Edition
- **Category:** Runtime / Core Game Engine & Target Platform
- **Purpose:** Provides the base Java game engine, world simulation, networking, and mod execution environment.

- **Why it is needed:** All Java mods target Minecraft: Java Edition classes, registries, data components, and Blaze3D rendering pipelines.

- **Required / Recommended / Optional status:** Required.

- **Installation method:** Install via the official Minecraft Launcher or dedicated server distribution from Minecraft.net.

- **Official website/repository:** <https://www.minecraft.net/>.

- **Version requirements:** Targets `26.1`–`26.3` (unobfuscated Game Drop era) or legacy `1.20.1`–`1.21.11` (obfuscated era).

- **Dependencies or prerequisites:** Matching Java runtime (Java 25 for `26.x`, Java 21 for `1.21.x`, Java 17 for `1.20.1`).

- **Compatibility notes:** Starting with `26.1`, JARs are unobfuscated at runtime with official Mojang names, `ItemStackTemplate` replaces pre-world `ItemStack` instantiation, and `26.3` enforces a one-way world upgrade.

- **Configuration requirements:** Accept `eula.txt` (`eula=true`) for dedicated servers; set `online-mode=false` only in isolated local testing environments.

- **Common alternatives:** None for Java Edition modding (Bedrock Edition uses a completely different engine and scripting/add-on model).
- **Advantages and disadvantages:** Advantages: Direct JVM access, rich modding ecosystem, and unobfuscated runtime names in `26.1+`. Disadvantages: Frequent breaking refactors across releases and strict EULA limits on redistributing vanilla code/assets.

- **Usage examples:** Running `./gradlew runClient` and `./gradlew runServer` during mod development and verification.

- **Implementation priority:** P0 — Immediate foundation.

### 2. Java Development Kit (JDK 25 / JDK 21 / JDK 17)

- **Name:** Java Development Kit (Eclipse Temurin / Microsoft OpenJDK)
- **Category:** Runtime / Compiler
- **Purpose:** Compiles Java/Kotlin mod sources into JVM bytecode and executes Gradle daemons and Minecraft client/server processes.

- **Why it is needed:** Required by Gradle, mod loader Gradle plugins, Mixin annotation processors, and Minecraft itself.

- **Required / Recommended / Optional status:** Required.

- **Installation method:** Install via Adoptium Eclipse Temurin, Microsoft OpenJDK, SDKMAN!, or IntelliJ IDEA's toolchain downloader.

- **Official website/repository:** <https://adoptium.net/> or <https://www.microsoft.com/openjdk>.

- **Version requirements:** JDK 25 (class file major version `69.0`) for Minecraft `26.1+`; JDK 21 for `1.21.x`; JDK 17 for `1.20.1`.

- **Dependencies or prerequisites:** 64-bit OS (`x86_64` or `aarch64`) and sufficient system RAM.

- **Compatibility notes:** Running Minecraft `26.x` on an older JDK throws `UnsupportedClassVersionError`; dedicated servers require an explicitly installed JDK rather than relying on launcher-bundled runtimes.

- **Configuration requirements:** Configure `org.gradle.java.home` in `gradle.properties` or set both IntelliJ Project SDK and Gradle JVM to JDK 25.

- **Common alternatives:** Oracle JDK, Azul Zulu, Liberica JDK.
- **Advantages and disadvantages:** Advantages: Eclipse Temurin and Microsoft OpenJDK are free, well-supported LTS/current builds across OSes. Disadvantages: Multi-version workspaces require managing multiple JDKs side by side.

- **Usage examples:** Setting `java.toolchain.languageVersion = JavaLanguageVersion.of(25)` in `build.gradle`.

- **Implementation priority:** P0 — Immediate foundation.

### 3. Gradle Build Tool & Wrapper (`gradlew`)

- **Name:** Gradle (with `gradle-wrapper.properties`)
- **Category:** Build Tool / Automation Tool
- **Purpose:** Manages dependencies, decompilation/remapping/artifact tasks, source sets, data generation, and run configurations.

- **Why it is needed:** All modern Minecraft modding toolchains (Loom, ModDevGradle, ForgeGradle, MultiLoader templates) are built as Gradle plugins.

- **Required / Recommended / Optional status:** Required.

- **Installation method:** Use the project's committed `./gradlew` / `gradlew.bat` wrapper or install Gradle globally.

- **Official website/repository:** <https://gradle.org/>.

- **Version requirements:** Gradle `9.4.0+` for unobfuscated Fabric Loom (`26.1+`); Gradle `9.1.0+` for NeoForge ModDevGradle `2.0.134+` on `26.1+`; Gradle `8.x` for ForgeGradle 6 (`1.20.1`).

- **Dependencies or prerequisites:** Compatible JDK installed and accessible to Gradle.

- **Compatibility notes:** Updating `distributionUrl` in `gradle/wrapper/gradle-wrapper.properties` ensures reproducible builds across machines and CI.

- **Configuration requirements:** Define repositories in `settings.gradle` / `build.gradle` and version properties in `gradle.properties` or `gradle/libs.versions.toml`.

- **Common alternatives:** Maven (rare in modern Minecraft modding due to specialized Loom/MDG/ForgeGradle plugin ecosystems).
- **Advantages and disadvantages:** Advantages: Incremental builds, configuration cache, subproject support, and rich modding plugins. Disadvantages: Cache corruption or version mismatches across `1.20.1` vs. `26.x` can require `--refresh-dependencies` or daemon resets.

- **Usage examples:** `./gradlew build`, `./gradlew runClient`, `./gradlew build --refresh-dependencies`.

- **Implementation priority:** P0 — Immediate foundation.

### 4. Target Mod Loader & Plugin (Fabric Loom / NeoForge ModDevGradle / ForgeGradle)

- **Name:** Fabric (`net.fabricmc.fabric-loom`), NeoForge (`net.neoforged.moddev`), or MinecraftForge (`ForgeGradle`)
- **Category:** Framework / SDK / Build Plugin
- **Purpose:** Provides mod loading, event/registry/networking/data APIs, and Gradle workspace integration.

- **Why it is needed:** Required to register blocks/items/components, hook game/render lifecycles, sync packets, and package runnable mod JARs.

- **Required / Recommended / Optional status:** Required (at least one loader matching your target Minecraft version(s)).

- **Installation method:** Declare the loader plugin and loader/API dependencies in `build.gradle` / `gradle.properties`.

- **Official website/repository:** <https://fabricmc.net/>, <https://neoforged.net/>, <https://files.minecraftforge.net/net/minecraftforge/forge/>.

- **Version requirements:** Fabric Loom `1.15+` (`net.fabricmc.fabric-loom`) for `26.1+` or `net.fabricmc.fabric-loom-remap` for `<= 1.21.11`; NeoForge MDG `2.0.134+` for `26.1+`; ForgeGradle 6 (`1.20.1`) or ForgeGradle 7 / MDG `legacyforge`.

- **Dependencies or prerequisites:** JDK 25 (`26.x`), JDK 21 (`1.21.x`), or JDK 17 (`1.20.1`), plus Fabric API on Fabric for standard gameplay/data/network helpers.

- **Compatibility notes:** Do not include `mappings` or `modImplementation` in unobfuscated `26.1+` Fabric Loom builds; in NeoForge `26.1+`, omit Parchment since Mojang parameter names are already present.

- **Configuration requirements:** Provide `fabric.mod.json` (Fabric) or `META-INF/neoforge.mods.toml` / `META-INF/mods.toml` (NeoForge/Forge) and configure `neoForge {}` or `loom {}` blocks.

- **Common alternatives:** Quilt (Quilt Loader is maintained, but little new mod development targets it compared to Fabric/NeoForge), or multi-loader wrappers (`jaredlll08/MultiLoader-Template`, Architectury Loom).

- **Advantages and disadvantages:** Advantages: Fabric is lightweight and fast; NeoForge offers rich built-in data attachments, payloads, and MDG run/test tooling; Forge remains strong on `1.20.1` and continues shipping `26.x` builds. Disadvantages: Divergent APIs across loaders require abstraction or loader-specific modules.

- **Usage examples:** Registering `DeferredRegister` in NeoForge (`@Mod` constructor receiving `IEventBus`) or `ModInitializer` + `PayloadTypeRegistry` in Fabric.

- **Implementation priority:** P0 — Immediate foundation.

### 5. Mod Metadata Manifest (`fabric.mod.json` / `neoforge.mods.toml` / `mods.toml`)

- **Name:** Mod Descriptor Manifest
- **Category:** Configuration File
- **Purpose:** Declares mod ID, version, entrypoints, dependencies, mixins, access wideners/transformers, and metadata.

- **Why it is needed:** Mod loaders read this file inside the built JAR to discover and initialize your mod.

- **Required / Recommended / Optional status:** Required.

- **Installation method:** Create at `src/main/resources/fabric.mod.json` (Fabric) or `src/main/resources/META-INF/neoforge.mods.toml` / `mods.toml` (NeoForge/Forge).

- **Official website/repository:** <https://docs.fabricmc.net/develop/loader/fabric-mod-json> and <https://docs.neoforged.net/docs/gettingstarted/modfiles>.

- **Version requirements:** `schemaVersion: 1` for `fabric.mod.json`; NeoForge format for `1.20.5+` / `26.x`.

- **Dependencies or prerequisites:** Valid mod ID (e.g., 2–64 ASCII chars starting with a letter in Fabric) and SemVer version.

- **Compatibility notes:** In Fabric `26.1+`, replace the removed `fabric` mod ID dependency with `fabric-api`.

- **Configuration requirements:** Keep entrypoints, mixin configs, and dependency constraints synchronized with your Gradle build and code.

- **Common alternatives:** Template-generated or datagen/Loom-assisted metadata files.

- **Advantages and disadvantages:** Advantages: Declarative, human-readable, and validated by loaders at startup. Disadvantages: Typos in class paths or mod IDs fail mod loading.

- **Usage examples:** Declaring `"main"`, `"client"`, and `"fabric-datagen"` entrypoints in `fabric.mod.json`.

- **Implementation priority:** P0 — Immediate foundation.

### 6. Git Version Control

- **Name:** Git
- **Category:** Version Control Tool
- **Purpose:** Tracks source history, branches, migrations (such as Yarn-to-Mojang mapping steps), and collaborative/agent changes.

- **Why it is needed:** Essential before risky mapping migrations, multi-loader refactors, and AI-orchestrated agent runs.

- **Required / Recommended / Optional status:** Required.

- **Installation method:** Install via OS package manager, Git for Windows, Xcode CLT, or <https://git-scm.com/>.

- **Official website/repository:** <https://git-scm.com/>.
- **Version requirements:** Modern Git `2.x` release.
- **Dependencies or prerequisites:** Local filesystem and `.gitignore` rules.
- **Compatibility notes:** Always commit or stash working changes before running `./gradlew migrateMappings` or agent edits.

- **Configuration requirements:** Configure `.gitignore` to exclude build outputs, decompiled dumps, local game assets, saves, and secrets.

- **Common alternatives:** Mercurial, Jujutsu (jj).
- **Advantages and disadvantages:** Advantages: Industry-standard branching, diffing, rollbacks, and CI/PR integration. Disadvantages: Large binary assets (`.nbt`, textures, models, videos) can bloat repositories if unconfigured.

- **Usage examples:** `git checkout -b port/26.3-mojang-names` before migrating mappings or running `mod-orchestrator`.

- **Implementation priority:** P0 — Immediate foundation.

---

## Recommended

### 1. IntelliJ IDEA (with Minecraft Development / MCDev Plugin)

- **Name:** IntelliJ IDEA (2025.3+) & MCDev Plugin
- **Category:** Development Tool / IDE Extension
- **Purpose:** Provides Java/Kotlin editing, refactoring, decompiled vanilla navigation, Mixin/Access Widener inspections, and run configurations.

- **Why it is needed:** Dramatically speeds up navigating Minecraft classes, diagnosing Mixin targets, and running client/server/gametest targets.

- **Required / Recommended / Optional status:** Recommended.

- **Installation method:** Install IntelliJ IDEA from JetBrains Toolbox or <https://www.jetbrains.com/idea/>, then install MCDev from the JetBrains Marketplace.

- **Official website/repository:** <https://www.jetbrains.com/idea/>.
- **Version requirements:** IntelliJ IDEA `2025.3+` recommended for `26.x` / Java 25 and Mixin workflows.

- **Dependencies or prerequisites:** Configured Project SDK and Gradle JVM set to Java 25 for `26.x` projects.

- **Compatibility notes:** When comparing code across workspaces (e.g., `1.21.11` vs `26.1`), set search scope to **All Places** with sources attached; if "Attach Sources" stalls, reload Gradle; if migrating plugins causes `Task idePostSync not found`, unregister `idePostSync` under Gradle **Tasks Activation**.

- **Configuration requirements:** Align Project SDK, Gradle JVM, and module language levels with your target Minecraft version.

- **Common alternatives:** VS Code (with Java/Gradle extensions), Eclipse (note: `jaredlll08/MultiLoader-Template` does not support Eclipse).

- **Advantages and disadvantages:** Advantages: Best-in-class JVM refactoring, decompiler UX, and MCDev helpers like **Copy / Paste Special -> AW Entry**. Disadvantages: High memory footprint and occasional IDE/Gradle cache sync quirks.

- **Usage examples:** Using **Find Usages** across **All Places** to trace how vanilla `26.1` refactored a method from `1.21.11`.

- **Implementation priority:** P1 — High impact on daily productivity.

### 2. `rehan-remade/universal-modder` & `um` CLI

- **Name:** Universal Modder (`universal-modder` + `um` CLI + `agents/` + `skills/`)
- **Category:** CLI Utilities / Automation Tools / AI Orchestration Framework
- **Purpose:** Structures AI coding assistants into `mod-orchestrator`, `mod-game-worker`, and `mod-offline-worker` roles with `um` commands, `SKILL.md` playbooks (`port-a-mod`, `publish-mod`, `mashup-mods`), and `knowledge/` notes.

- **Why it is needed:** Prevents AI agents from drifting into broken builds, hallucinating APIs, or mixing offline code analysis with live game execution.

- **Required / Recommended / Optional status:** Recommended.

- **Installation method:** Install CLI via `uv tool install git+<https://github.com/rehan-remade/universal-modder>` or `pipx`, and install agent plugin/skills via `npx skills add <https://github.com/rehan-remade/universal-modder>` or clone/plugin flags.

- **Official website/repository:** <https://github.com/rehan-remade/universal-modder>.

- **Version requirements:** Python `3.10+`, Git, `ffmpeg` (optional Blender for 3D renders).

- **Dependencies or prerequisites:** Supported AI coding CLI/IDE (Claude Code, Codex, Gemini CLI, VS Code/Copilot, Cursor, OpenCode, TypingMind).

- **Compatibility notes:** Dedicated `skills/mod-any-game/references/engines/minecraft.md` was inaccessible in the research source, and root Gradle scripts are not present (see `examples/minecraft-gta5-passthrough` for a `26.3` Fabric Gradle example).

- **Configuration requirements:** Set up `.gitignore` and run `um publish check` to prevent committing game files, decompiled dumps, or API keys.

- **Common alternatives:** Manual prompting without subagent isolation or generic coding assistant rules.
- **Advantages and disadvantages:** Advantages: Enforces verification against logs/files, isolates live game testing to `mod-game-worker`, and provides `um scan`, `um backup`, `um win`, `um video`, and `um publish check`. Disadvantages: Adds orchestration overhead for trivial single-file tweaks; requires disciplined increment sizing to avoid context/token limits.

- **Usage examples:** `claude --plugin-dir . --agent mod-orchestrator` and `um publish check` prior to release.

- **Implementation priority:** P1 — Essential for AI-assisted and cross-game/porting workflows.

### 3. MixinExtras & Access Wideners / Access Transformers

- **Name:** MixinExtras + Access Wideners (Fabric) / Access Transformers (NeoForge & Forge)
- **Category:** Libraries / Bytecode & Access Modification Tools
- **Purpose:** Safely modifies vanilla visibility/mutability and injects composable hooks into Minecraft classes.

- **Why it is needed:** Allows extending or accessing non-public/final vanilla internals without brittle bytecode overwrites or conflicting `@Redirect` injections.

- **Required / Recommended / Optional status:** Recommended.

- **Installation method:** Rely on MixinExtras bundled with modern Fabric Loader (`0.5.0+` bundled since Loader `0.17.0`) or declare dependencies/AT configs in Gradle and manifest files.

- **Official website/repository:** <https://github.com/LlamaLad7/MixinExtras>, <https://docs.fabricmc.net/develop/class-tweakers/access-widening>, <https://docs.neoforged.net/toolchain/docs/plugins/mdg/>.

- **Version requirements:** MixinExtras `0.5.0+` (for Expressions support on Fabric Loader `0.17.0+`); `META-INF/accesstransformer.cfg` for NeoForge/Forge.

- **Dependencies or prerequisites:** Mixin subsystem provided by mod loader.

- **Compatibility notes:** Always write Mixin classes in Java even in Kotlin mods (Kotlin bytecode is incompatible with Mixin); prefer `@WrapOperation` and `@ModifyExpressionValue` over `@Redirect`; in NeoForge `26.1+`, use Mojang names directly rather than legacy remapped names.

- **Configuration requirements:** Register `.accesswidener` in `fabric.mod.json` or configure `accessTransformers` in the `neoForge` block.

- **Common alternatives:** Raw Mixin `@Redirect` (discouraged due to mod conflicts) or NeoForge `interfaceInjectionData` (for dev-time interface injection).

- **Advantages and disadvantages:** Advantages: Composable hooks preserve multi-mod compatibility and cleaner stack traces. Disadvantages: Mixin bytecode manipulation still breaks when vanilla method signatures or internal structures change across updates.

- **Usage examples:** Using `@WrapOperation` or `@ModifyExpressionValue` in Java Mixins and `mcsrc.dev` descriptors for Access Wideners.

- **Implementation priority:** P1 — Core technique for non-invasive vanilla integration.

### 4. Multi-Loader Architecture (`jaredlll08/MultiLoader-Template` or Architectury Loom + Stonecutter)

- **Name:** Multi-Loader / Multi-Version Template (`ServiceLoader` common source set or Architectury Loom + Stonecutter)
- **Category:** Frameworks / Build Architecture / Code Organization
- **Purpose:** Shares common gameplay logic across Fabric, NeoForge, and/or Forge—and optionally across Minecraft versions—without copy-paste drift.

- **Why it is needed:** Eliminates duplicate bug fixes and feature logic when targeting multiple loaders or game releases.

- **Required / Recommended / Optional status:** Recommended (whenever targeting 2+ loaders or multiple Minecraft versions).

- **Installation method:** Clone or scaffold from `jaredlll08/MultiLoader-Template` (`common` + `neoforge` + `fabric` via `ServiceLoader`) or an Architectury Loom + Stonecutter setup.

- **Official website/repository:** <https://github.com/jaredlll08/MultiLoader-Template> and <https://github.com/ThePandaOliver/Multiloader-Template>.

- **Version requirements:** Java 25 and matching Gradle/Loom/MDG versions for `26.3` targets.

- **Dependencies or prerequisites:** Subproject structure (`common` plus per-loader modules) and Java `ServiceLoader` interfaces.

- **Compatibility notes:** Keep `common` free of loader-specific imports; ensure `rootProject.name` in `settings.gradle` matches the root directory name; note that `thebuildcraft/Universal-Mod-Template` is explicitly marked unfinished.

- **Configuration requirements:** Define service providers in `META-INF/services/` per loader and wire `include(...)` subprojects in `settings.gradle`.

- **Common alternatives:** Separate per-loader repositories, `NyfsMultiLoader-Template`, `Kotlin-Multiloader-Template`, or `multiloader-stonecutter` + Forgix.

- **Advantages and disadvantages:** Advantages: `ServiceLoader` has zero third-party runtime dependencies and clean subproject boundaries; Stonecutter streamlines multi-version diffs. Disadvantages: Boilerplate service interfaces for platform-specific actions and heavier Gradle configuration for multi-version preprocessors.

- **Usage examples:** Defining a `PlatformHelper` interface in `common` implemented separately in `fabric` and `neoforge` subprojects.

- **Implementation priority:** P1 — Essential once supporting more than one loader or version.

### 5. Data Generation & Automated Testing (`GameTest` + `runServer` + Synthetic Oracles)

- **Name:** Datagen Pipelines, In-Game `GameTest`, Dedicated Server (`runServer`), and Headless/Synthetic Test Oracles
- **Category:** Testing Tools / Code Generators / Data Processing Tools
- **Purpose:** Programmatically generates block/item models, tags, recipes, and loot/data files, and verifies mechanics in-game or headlessly.

- **Why it is needed:** Prevents manual JSON/model drift across `26.x` data-driven changes and catches server/desync/simulation bugs before release.

- **Required / Recommended / Optional status:** Recommended.

- **Installation method:** Enable datagen entrypoints/tasks (`fabric-datagen`, NeoForge `GatherDataEvent.Client` / `runClientData`) and `@GameTest` / headless test suites in Gradle.

- **Official website/repository:** <https://wiki.fabricmc.net/tutorial:datagen_setup>, <https://docs.neoforged.net/docs/misc/gametest>, <https://docs.neoforged.net/docs/resources/>.

- **Version requirements:** NeoForge `1.21.4+` / `26.x` `GatherDataEvent.Client` and `ModelProvider` (`ExtendedModelTemplateBuilder` / `TextureMapping`); Java 25 for `26.x`.

- **Dependencies or prerequisites:** Valid test structures (`.nbt`), test environment JSONs (`test_environment/*.json`), and accepted `eula.txt` for server runs.

- **Compatibility notes:** NeoForge recommends placing datagen providers in `GatherDataEvent.Client` to avoid split outputs across directories, and running `runGameTestServer` can terminate the Gradle daemon on forced exit.

- **Configuration requirements:** Configure output directories and `runGameTestServer` / `runServer` tasks in Gradle.

- **Common alternatives:** Hand-written JSON assets/data files or manual-only playtesting.

- **Advantages and disadvantages:** Advantages: Repeatable asset/data generation, deterministic simulation testing (`mashup-mods` headless bench), and early catch of server-side bugs. Disadvantages: Initial setup time for datagen providers, `.nbt` structures, and synthetic harnesses.

- **Usage examples:** Running `./gradlew runClientData`, `./gradlew runGameTestServer`, and `./gradlew runServer` (with `online-mode=false` locally).

- **Implementation priority:** P1 — High impact on reliability and maintainability.

### 6. `spark` Profiler & Mod Publishing Automation (`MC-Publish` / `modpublisher`)

- **Name:** `spark` Profiler & Modrinth/CurseForge Publishing Plugins (`MC-Publish` / `modpublisher`)
- **Category:** Profiling Tools / Deployment Tools / Automation Tools
- **Purpose:** Diagnoses tick/render bottlenecks and automates multi-platform mod releases to Modrinth, CurseForge, and GitHub.

- **Why it is needed:** Speeds up performance tuning in complex mods and reduces manual release mistakes across loaders and versions.

- **Required / Recommended / Optional status:** Recommended.

- **Installation method:** Add `spark` to dev/test environments and configure `MC-Publish` or `modpublisher` in Gradle with CI secrets.

- **Official website/repository:** <https://spark.lucko.me/>.

- **Version requirements:** Compatible with your target Minecraft/loader release; note that full `mod-publish-plugin` Gradle DSL snippets and JFR flags were not detailed in the retrieved notebook source.

- **Dependencies or prerequisites:** API tokens/credentials stored securely in CI/environment variables (never committed to Git).

- **Compatibility notes:** Ensure published artifacts pass `um publish check` and do not bundle disallowed vanilla/decompiled assets.

- **Configuration requirements:** Configure target loaders, game versions, changelogs, and environment-backed release tokens.

- **Common alternatives:** Manual uploading to Modrinth/CurseForge, `mod-publish-plugin`, or raw `java -XX:StartFlightRecording` profiling.
- **Advantages and disadvantages:** Advantages: Fast tick profiling and consistent, repeatable mod releases. Disadvantages: External token management and platform metadata rules can fail CI jobs if misconfigured.

- **Usage examples:** Profiling server tick spikes with `spark` during heavy entity/simulation load and publishing JARs via CI on tagged releases.

- **Implementation priority:** P2 — Crucial once moving past local prototypes to production releases.

---

## Optional

### 1. Generative & Conversion Asset Pipeline (`um fal`, `um comfy`, `um sprixen`, `um voidless`, `um sprite`, `um render3d`, Blender, `ffmpeg`)

- **Name:** Generative & Asset Conversion Pipeline (`um fal`, ComfyUI, Sprixen, Voidless, `um sprite`, `um render3d`, Blender, `ffmpeg`)
- **Category:** Asset Pipelines / Content Creation Tools / Conversion Utilities
- **Purpose:** Generates 2D sprites, pixel art, textures, 3D GLB models, audio, sprite sheets, orthographic renders, and video showcases.

- **Why it is needed:** Accelerates custom art, 3D assets, and demo media creation for feature-rich or mashup mods.

- **Required / Recommended / Optional status:** Optional.

- **Installation method:** Install `um` CLI and optional tools such as Blender and `ffmpeg`; configure API keys (such as `fal`) or local ComfyUI/Voidless/Sprixen setups.

- **Official website/repository:** <https://github.com/rehan-remade/universal-modder>, <https://www.blender.org/>, <https://ffmpeg.org/>.

- **Version requirements:** Python `3.10+`, `ffmpeg`, and optional Blender / local GPU runtime for ComfyUI.

- **Dependencies or prerequisites:** `fal` API key for `fal` MCP / `um fal`, or local ComfyUI server for `um comfy`.

- **Compatibility notes:** Route final Minecraft rendering through Blaze3D (not raw OpenGL) and keep generated assets EULA-compliant.

- **Configuration requirements:** Store API keys in environment variables/secret stores rather than source files; verify alpha/cutout/palette fitting for target engines.

- **Common alternatives:** Blockbench, Aseprite, manual Photoshop/GIMP editing, or hand-authored sound/3D assets.
- **Advantages and disadvantages:** Advantages: Rapid prototyping of sprites, 3D models, audio, and showcase videos. Disadvantages: External API costs, GPU requirements for local models, and occasional style inconsistency requiring manual polish.

- **Usage examples:** Generating custom weapons/sprites with `um fal` / `um sprite` or cutting a release clip with `um video`.

- **Implementation priority:** P3 — Add when custom media/assets are needed.

### 2. Cross-Game / Headless Simulation & Passthrough Integrations (`um win`, `fakehost.py` / `fakegta.cpp`, ScriptHookV, ReShade)

- **Name:** Cross-Game Passthrough & Headless Simulation Stack (`um win`, synthetic oracles, ScriptHookV, ReShade)
- **Category:** Third-Party Integrations / Testing Tools / Optional Enhancements
- **Purpose:** Enables cross-game bridges (such as Minecraft ↔ GTA V Story Mode) or decoupled headless simulations inside Minecraft.

- **Why it is needed:** Useful for experimental mashup/passthrough mods where external engines or decoupled tick simulations drive gameplay.

- **Required / Recommended / Optional status:** Optional.

- **Installation method:** Follow `universal-modder` skills (`mashup-mods`) and examples (`examples/minecraft-gta5-passthrough`) using synthetic test harnesses (`fakehost.py`, `fakegta.cpp`) and `um win`.

- **Official website/repository:** <https://github.com/rehan-remade/universal-modder>.

- **Version requirements:** Windows isolation for `um win` and Windows-only native game hooks (e.g., ScriptHookV / ReShade); Minecraft `26.3` verified in example passthrough.

- **Dependencies or prerequisites:** Strict offline single-player mode with anti-cheat disabled (e.g., `-nobattleye` for GTA V Story Mode; never on multiplayer or anti-cheat servers).

- **Compatibility notes:** Known limitations in the documented `26.3` GTA V passthrough include GTA's pause menu halting ScriptHookV scripts and leaving the final Minecraft frame frozen.

- **Configuration requirements:** Configure local IPC/WebSocket/shared memory bridges and run synthetic oracles before launching external games.

- **Common alternatives:** Standard single-game Minecraft mods or client/server data-pack mechanics.
- **Advantages and disadvantages:** Advantages: Enables ambitious cross-engine experiences and deterministic headless simulation testing. Disadvantages: Platform lock-in (Windows/native hooks), high debugging complexity, and strict offline/anti-cheat constraints.

- **Usage examples:** Running `fakehost.py` to validate frame/pose alignment before testing Minecraft + GTA V Story Mode passthrough.

- **Implementation priority:** P3 — Only for cross-game or decoupled simulation projects.

### 3. Kotlin Language & `libs.versions.toml` Version Catalogs

- **Name:** Kotlin for Minecraft (`Kotlin-Multiloader-Template` / Fabric Language Kotlin) & Gradle `libs.versions.toml`
- **Category:** Frameworks / Build Tools / Quality-of-Life Utilities
- **Purpose:** Centralizes dependency versions in a Gradle catalog and optionally enables concise Kotlin code for non-Mixin mod logic.

- **Why it is needed:** Simplifies version upgrades across multi-module builds and improves type-safe DSL/data modeling where desired.

- **Required / Recommended / Optional status:** Optional.

- **Installation method:** Add `gradle/libs.versions.toml` in Gradle and configure Kotlin language plugins if using Kotlin.

- **Official website/repository:** <https://kotlinlang.org/>, <https://github.com/Erdragh/Kotlin-Multiloader-Template>, <https://docs.gradle.org/current/userguide/platforms.html>.

- **Version requirements:** Compatible with your Gradle and Java 25 / 21 / 17 toolchain.

- **Dependencies or prerequisites:** Gradle version catalog support and loader language adapter if exposing Kotlin entrypoints.

- **Compatibility notes:** **All Mixin classes must remain written in Java**, as Kotlin bytecode is incompatible with Mixin.

- **Configuration requirements:** Define `[versions]`, `[libraries]`, and `[plugins]` in `gradle/libs.versions.toml`.

- **Common alternatives:** Pure Java with `gradle.properties` version constants.

- **Advantages and disadvantages:** Advantages: Cleaner dependency management via version catalogs and expressive non-Mixin code. Disadvantages: Extra runtime/language adapter considerations and strict rule keeping Mixins in Java.

- **Usage examples:** Centralizing Fabric Loader, Fabric API, and NeoForge versions in `gradle/libs.versions.toml`.

- **Implementation priority:** P2 — Useful for medium/large multi-module codebases.

---

## Missing Components, Best Alternatives, & Obsolete/Conflicting Tools

### Previously Missing Components: Status as of 2026-12-01

| Component | Status | Where |
| --- | --- | --- |
| CI/CD workflow and secret hygiene | ✅ Done | `.github/workflows/build.yml` builds the extension and a scaffolded mod. The template ships its own CI. `umm validate` flags committed tokens. |
| Static project validation | ✅ Done | `umm validate`, the `umm_validate` MCP tool and Mod Studio **Health**, also shown in the Problems panel |
| Pinned mapping and API migration checklist (1.21.11 → 26.x) | ✅ Done | `skills/minecraft-toolchains/SKILL.md` |
| Live toolchain version resolution | ✅ Done | `umm versions` / `outdated` / `update`, Mod Studio **Versions** |
| Crash and log triage | ✅ Done | `umm_logs`, the `crash-debugging` skill, the `minecraft-crash-doctor` agent and the **Open Latest Crash Report** command |
| Open-source reference catalog | ✅ Done | `data/catalog.json`, [OPENSOURCE.md](OPENSOURCE.md), `umm refs`, Mod Studio **Explore** |
| GameTest example in the template | ⏳ Planned | See [ROADMAP.md](ROADMAP.md) |
| Automated publishing in the template | ⏳ Planned | See [ROADMAP.md](ROADMAP.md) |

### Best-in-Class Modern Alternatives

- **Unobfuscated `26.1+` Builds:** Prefer `net.fabricmc.fabric-loom` (`1.15+`) with Gradle `9.4+` and no `mappings` block for Fabric `26.1+`, and ModDevGradle (`2.0.134+`) with Gradle `9.1+` for NeoForge `26.1+`.

- **Cross-Loader Development:** Use `jaredlll08/MultiLoader-Template` (`ServiceLoader` + `common`/`fabric`/`neoforge`) for zero runtime dependencies on `26.3`+, or Architectury Loom + Stonecutter when managing multi-version diffs in one codebase.

- **Composable Bytecode Hooks:** Prefer MixinExtras (`@WrapOperation`, `@ModifyExpressionValue`) and Access Wideners / Access Transformers over legacy `@Redirect` or raw reflection.

### Obsolete, Deprecated, Redundant, or Conflicting Tools

- **Code Obfuscation & Yarn Mappings on `26.1+`:** Minecraft `26.1+` removes obfuscation and Fabric deprecated/dropped Yarn mappings after `1.21.11`; including `mappings loom.officialMojangMappings()` or `modImplementation` in `26.1+` Fabric Loom breaks builds.

- **Legacy `fabric-loom` Plugin ID & Parchment on `26.1+`:** Use `net.fabricmc.fabric-loom` for `26.1+` and `net.fabricmc.fabric-loom-remap` for `<= 1.21.11`; Parchment is unnecessary on `26.1+` because Mojang parameter names are already present.

- **Raw OpenGL Calls & Pre-World `ItemStack` Instantiation (`26.1+`):** Raw OpenGL conflicts with `26.2+` Vulkan/Blaze3D requirements, and instantiating `ItemStack` before world load or mutating `ItemStack` copies without `DataComponentType` / `ItemStackTemplate` causes bugs/errors.

- **Mixin `@Redirect` & Unpinned/Unfinished Templates:** `@Redirect` causes mod conflicts; `thebuildcraft/Universal-Mod-Template` is explicitly unfinished.

---

## Workflow, Operational Excellence, & Architectural Integration

### Workflow & Ecosystem Recommendations

- **Strict Agent & Environment Separation:** Let `mod-offline-worker` analyze APIs/decompiles and build synthetic/headless tests while `mod-game-worker` owns compilation, deployment, and live game verification, with `mod-orchestrator` verifying claims against logs and files.

- **Incremental Feature & Porting Slices:** Port or build in small, testable increments with resumable status tracking and script-extracted constants rather than manual copy-paste.

### Security, Performance, Testing, Deployment, & Scalability

- **Security & EULA Compliance:** Never redistribute Mojang code/assets or decompiled dumps; enforce offline single-player rules with anti-cheat disabled for native/cross-game hooks; keep secrets/tokens out of version control and run `um publish check` before publishing.

- **Performance & Scalability:** Use Blaze3D rendering, batch high-frequency projectiles/particles per tick, run headless simulations at a fixed step rate (e.g., 60 steps/s) behind shared coordinate mapping, mark dirty state (`setChanged()` / `setUnsaved(true)`), validate chunk bounds (`Level#hasChunkAt`) on incoming coordinates, and profile with `spark`.

- **Testing & Deployment:** Pair unit/headless tests and synthetic oracles with `runGameTestServer`, `runServer`, and `runClient`, then automate multi-platform packaging and release publishing.

### How Components Integrate Across the Architecture

- **Build & Loader Layer (`JDK 25` + `Gradle 9.x` + `Fabric Loom` / `MDG` / `MultiLoader`):** Compiles shared/common and loader-specific modules into runnable dev environments and distributable mod JARs.

- **Mod & Gameplay Layer (Manifests, Registries, Payloads/Networking, Data Attachments/Components, MixinExtras/ATs):** Connects your mod logic to Minecraft's tick loop, Blaze3D renderer, data packs, and persistent storage.

- **Orchestration, Verification & Release Layer (`universal-modder` + `um` + Datagen/`GameTest` + `spark` + Publishing):** Coordinates AI/human development, validates behavior offline and in-game, profiles performance, enforces compliance, and ships releases.

---

## Final Recommended Technology Stack (verified 2026-12-01)

| Layer | Choice | Current version |
| --- | --- | --- |
| Game and runtime | Minecraft Java **26.3**, with 1.20.1 or 1.21.x branches only when needed | JDK **25** (Temurin or Microsoft) |
| Build | Gradle wrapper with the foojay toolchain resolver | Gradle **9.9.3** |
| Fabric | `net.fabricmc.fabric-loom`, no mappings | Loom **1.19.6**, Loader **0.20.1**, API **0.167.0+26.3** |
| NeoForge | ModDevGradle | NeoForge **26.3.0.118**, MDG **2.0.149** |
| Forge (optional) | ForgeGradle 7 | Forge **66.1.9**, FG **7.0.41** |
| Multi-loader layout | `common` + loaders + ServiceLoader (the MultiLoader-Template pattern, used by this repo's template) | n/a |
| Multi-version | Stonecutter or Architectury Loom | n/a |
| Bytecode | MixinExtras (bundled), access wideners and access transformers | n/a |
| IDE | VS Code with this extension and the Java pack, or IntelliJ IDEA 2025.3+ with MCDev | n/a |
| Verification | `umm validate`, datagen, GameTest, `runServer`/`runClient`, spark | n/a |
| AI tooling | This repo's agent plugin (skills, agents, MCP). Optionally rehan-remade/universal-modder for cross-game work. | n/a |
| Release | mod-publish-plugin or mc-publish to Modrinth, CurseForge and GitHub | n/a |

Run `node scripts/umm.mjs versions --mc 26.3` for the live values.
