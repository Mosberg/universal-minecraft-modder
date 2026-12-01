# Blockbench, LibreSprite & Asset Pipeline Workflow

> **Status, verified 2026-12-01.** Current stable toolchain for Minecraft **26.3**, the latest release; 26.4 is in
> pre-release: Java 25, Gradle 9.9.3, Fabric Loom 1.19.6 (`net.fabricmc.fabric-loom`), Fabric Loader 0.20.1,
> Fabric API 0.167.0+26.3, NeoForge 26.3.0.118 with ModDevGradle 2.0.149, Forge 66.1.9 with ForgeGradle 7.0.41.
> Versions in the text below are minimums or were correct when it was researched. For live values, run
> `node scripts/umm.mjs versions --mc 26.3` or use Mod Studio's **Versions** tab. "`um`" commands refer to the
> separate [rehan-remade/universal-modder](https://github.com/rehan-remade/universal-modder) CLI. This
> repository's equivalents are `umm validate` (including the secret scan), `umm versions` and `umm new`.

- Standard client asset layout under src/main/resources/assets/<modid>/: blockstates/, items/, models/block/, models/item/, textures/block/, textures/item/.
- Blockbench: low-poly 3D modeling, UV mapping, Display Mode transforms, and Modded Entity / Java Block/Item export.
- LibreSprite: pixel art and frame-by-frame animation with tiled drawing mode, onion skinning, and vertical sprite sheet export (0 border/padding, height = multiple of frame width).
- Animated textures use <name>.png.mcmeta alongside <name>.png with game-tick timing (20 ticks = 1s), e.g., frametime, interpolate, and frames array.
- Run datagen (:fabric:runDatagen / :neoforge:runClientData), launch :fabric:runClient or :neoforge:runClient, and press F3 + T in-game to hot-reload resources.
