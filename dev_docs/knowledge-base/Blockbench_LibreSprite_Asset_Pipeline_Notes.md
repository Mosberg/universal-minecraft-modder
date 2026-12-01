# Blockbench, LibreSprite & Asset Pipeline Workflow
- Standard client asset layout under src/main/resources/assets/<modid>/: blockstates/, items/, models/block/, models/item/, textures/block/, textures/item/.
- Blockbench: low-poly 3D modeling, UV mapping, Display Mode transforms, and Modded Entity / Java Block/Item export.
- LibreSprite: pixel art and frame-by-frame animation with tiled drawing mode, onion skinning, and vertical sprite sheet export (0 border/padding, height = multiple of frame width).
- Animated textures use <name>.png.mcmeta alongside <name>.png with game-tick timing (20 ticks = 1s), e.g., frametime, interpolate, and frames array.
- Run datagen (:fabric:runDatagen / :neoforge:runClientData), launch :fabric:runClient or :neoforge:runClient, and press F3 + T in-game to hot-reload resources.
