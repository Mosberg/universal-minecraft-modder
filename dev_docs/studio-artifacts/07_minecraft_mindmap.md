# Universal Minecraft Modder Mindmap

Reviewed 2026-12-01.

## Comprehensive Ecosystem View

- **Modding Eras**:
  - Obfuscated era (1.20.1 to 1.21.11): Java 17/21, Mojang/Yarn/Parchment mappings, remapping Loom (`net.fabricmc.fabric-loom-remap`).
  - Game Drop era:
    - 26.1 to 26.3, with 26.4 in pre-release: Java 25 (class file 69.0), unobfuscated jars, Blaze3D (optional Vulkan backend from 26.2), `ItemStackTemplate`.
- **Build Tools & Loaders** (current on 2026-12-01):
  - Gradle 9.9.3.
  - Fabric Loom 1.19.6 (`net.fabricmc.fabric-loom`), Loader 0.20.1, API 0.167.0+26.3.
  - NeoForge 26.3.0.118 with ModDevGradle 2.0.149.
  - Forge 66.1.9 with ForgeGradle 7.
  - Multi-loader: the `common` + loaders + `ServiceLoader` pattern (MultiLoader-Template, this repo's template), Architectury, Stonecutter for multi-version builds.
- **Asset & Data Pipelines**:
  - Datagen (`runDatagen` on Fabric, `runData`/`runClientData` on NeoForge), Blockbench models, LibreSprite pixel art.
- **AI & Quality Assurance**:
  - This repo's agent plugin:
    - Skills, plus the agents `minecraft-mod-architect`, `minecraft-mod-reviewer` and `minecraft-crash-doctor`.
    - The `minecraft-modder` MCP server (`umm_validate`, `umm_versions`, `umm_logs`, `umm_references`, …).
  - External option: rehan-remade/universal-modder roles (`mod-orchestrator`, `mod-game-worker`, `mod-offline-worker`) and `um publish check`.
  - `@GameTest`, `spark` profiling, and `umm validate` for repository hygiene, including the secret scan.
- **Learning from open source**: [OPENSOURCE.md](../OPENSOURCE.md), `umm refs`, the Mod Studio **Explore** tab.
