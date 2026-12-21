# Minecraft Modding Inventory and Stack Architecture

A condensed inventory of the stack. See [COMPONENTS.md](../COMPONENTS.md) for full details.

<!-- AUTO:status (generated from data/versions.json by npm run docs:update) -->
> [!NOTE]
> **Status, verified 2026-12-21.** Latest Minecraft release: **26.4.1** (2026-12-17); latest
> snapshot: 26.4.1. Current toolchain: Java 25, Gradle 9.9.4, Fabric Loom 1.20.2
> (`net.fabricmc.fabric-loom`), Fabric Loader 0.20.1, Fabric API 0.170.0+26.4.1, NeoForge 26.4.1.4-beta with
> ModDevGradle 2.0.151, Forge 68.0.1 with ForgeGradle 7.0.42. Versions in the text below are minimums or
> were correct when researched; for live values run `node scripts/umm.mjs versions --mc 26.4.1`.
> "`um`" commands refer to the separate [rehan-remade/universal-modder](https://github.com/rehan-remade/universal-modder) CLI; this repository's equivalents are `umm validate`, `umm versions` and `umm new`.
<!-- /AUTO:status -->

## Required

- Minecraft: Java Edition (26.1–26.3 unobfuscated on Java 25; 1.20.1–1.21.11 legacy on Java 17/21)
- Java Development Kit (JDK 25 for 26.x, JDK 21 for 1.21.x, JDK 17 for 1.20.1; Eclipse Temurin or Microsoft OpenJDK)
- Gradle Build Tool & Wrapper (Gradle 9.4.0+ for unobfuscated Fabric Loom 26.1+; Gradle 9.1.0+ for NeoForge MDG 2.0.134+ on 26.1+; Gradle 8.x for ForgeGradle 6 on 1.20.1)
- Target Mod Loader & Plugin (Fabric Loom net.fabricmc.fabric-loom 1.15+ or fabric-loom-remap for <= 1.21.11; NeoForge ModDevGradle 2.0.134+; MinecraftForge ForgeGradle 6/7 or MDG legacyforge)
- Mod Metadata Manifest (fabric.mod.json with schemaVersion 1 and fabric-api dependency on 26.1+; META-INF/neoforge.mods.toml on NeoForge 1.20.5+/26.x; META-INF/mods.toml on Forge)
- Git Version Control (with .gitignore blocking build outputs, decompiled dumps, saves, logs, crash-reports, and secrets)

## Recommended

- IntelliJ IDEA (2025.3+) & MCDev Plugin (Java 25 SDK/Gradle JVM, All Places search, AW Entry helper)
- Universal Modder (rehan-remade/universal-modder + um CLI + mod-orchestrator / mod-game-worker / mod-offline-worker + port-a-mod / mashup-mods / publish-mod)
- MixinExtras (0.5.0+, @WrapOperation, @ModifyExpressionValue, keeping Mixins in Java) + Access Wideners / Access Transformers
- Multi-Loader Architecture (jaredlll08/MultiLoader-Template via ServiceLoader, or Architectury Loom + Stonecutter; avoid unfinished templates like thebuildcraft/Universal-Mod-Template)
- Data Generation & Automated Testing (fabric-datagen, NeoForge GatherDataEvent.Client / runClientData, @GameTest / runGameTestServer, runServer, headless/synthetic oracles)
- spark Profiler & Mod Publishing Automation (MC-Publish / modpublisher + um publish check)

## Optional

- Generative & Conversion Asset Pipeline (Blockbench, LibreSprite, Blender, ffmpeg, um fal, um comfy, um sprixen, um voidless, um sprite, um render3d, um video)
- Cross-Game Passthrough & Headless Simulation Stack (um win, fakehost.py, fakegta.cpp, ScriptHookV, ReShade, offline single-player with anti-cheat disabled)
- Kotlin Language & Gradle libs.versions.toml Version Catalogs (keep Mixin classes in Java)

## Key 26.1–26.3 Rules & Pitfalls

- No obfuscation or Yarn mappings on 26.1+; remove mappings block and modImplementation in 26.1+ Fabric Loom builds.
- ItemStackTemplate replaces pre-world ItemStack instantiation in 26.1+.
- Blaze3D is mandatory over raw OpenGL (especially with 26.2 Vulkan support).
- 26.3 introduces a one-way world upgrade and whitelist=on by default in new server.properties.
