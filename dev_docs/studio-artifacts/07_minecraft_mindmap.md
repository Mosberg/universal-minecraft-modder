# Universal Minecraft Modder Mindmap

## Comprehensive Ecosystem View

- **Modding Eras**:
  - Obfuscated Era (1.20.1 - 1.21.11): Java 17/21, Mojang/Yarn Mappings.
  - Game Drop Era (26.1 - 26.3+): Java 25 (Class file 69.0), Unobfuscated JARs, Vulkan/Blaze3D, `ItemStackTemplate`.
- **Build Tools & Loaders**:
  - Fabric Loom (1.15+), NeoForge ModDevGradle (2.0+), ForgeGradle.
  - Multi-Loader Template (`jaredlll08/MultiLoader-Template`), `ServiceLoader` pattern, Architectury.
- **Asset & Data Pipelines**:
  - Datagen (`runDatagen` / `runClientData`), Blockbench 3D models, LibreSprite pixel art.
- **AI & Quality Assurance**:
  - Agent roles (`mod-orchestrator`, `mod-game-worker`, `mod-offline-worker`).
  - `@GameTest` framework, `spark` profiling, `um publish check` repository hygiene.
