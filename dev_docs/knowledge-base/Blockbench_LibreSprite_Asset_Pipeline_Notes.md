# Blockbench, LibreSprite & Asset Pipeline Workflow

<!-- AUTO:status (generated from data/versions.json by npm run docs:update) -->
> [!NOTE]
> **Status, verified 2026-12-21.** Latest Minecraft release: **26.4.1** (2026-12-17); latest
> snapshot: 26.4.1. Current toolchain: Java 25, Gradle 9.9.4, Fabric Loom 1.20.2
> (`net.fabricmc.fabric-loom`), Fabric Loader 0.20.1, Fabric API 0.170.0+26.4.1, NeoForge 26.4.1.4-beta with
> ModDevGradle 2.0.151, Forge 68.0.1 with ForgeGradle 7.0.42. Versions in the text below are minimums or
> were correct when researched; for live values run `node scripts/umm.mjs versions --mc 26.4.1`.
> "`um`" commands refer to the separate [rehan-remade/universal-modder](https://github.com/rehan-remade/universal-modder) CLI; this repository's equivalents are `umm validate`, `umm versions` and `umm new`.
<!-- /AUTO:status -->

- Standard client asset layout under src/main/resources/assets/<modid>/: blockstates/, items/, models/block/, models/item/, textures/block/, textures/item/.
- Blockbench: low-poly 3D modeling, UV mapping, Display Mode transforms, and Modded Entity / Java Block/Item export.
- LibreSprite: pixel art and frame-by-frame animation with tiled drawing mode, onion skinning, and vertical sprite sheet export (0 border/padding, height = multiple of frame width).
- Animated textures use <name>.png.mcmeta alongside <name>.png with game-tick timing (20 ticks = 1s), e.g., frametime, interpolate, and frames array.
- Run datagen (:fabric:runDatagen / :neoforge:runClientData), launch :fabric:runClient or :neoforge:runClient, and press F3 + T in-game to hot-reload resources.
