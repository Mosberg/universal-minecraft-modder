# Minecraft Modding Mindmap

Reviewed 2026-12-01.

## Structure & Node Connections

- **Mappings & Remapping**:
  - Obfuscated versions (≤ 1.21.11) map names with Mojang mappings, Yarn or Parchment parameter names.
  - 26.1+ ships Mojang names at runtime, so no mappings are needed and Yarn is unsupported.
- **Class Loading**: `KnotClassLoader` (Fabric) vs. `ModuleClassLoader` (NeoForge).
- **Bytecode Modification**:
  - SpongePowered Mixin (Fabric ships a maintained fork) and MixinExtras 0.5.x (`@WrapOperation`, `@ModifyExpressionValue`, Expressions).
  - Access Wideners (Fabric) and Access Transformers (`accesstransformer.cfg`).
- **Registry & Worldgen**:
  - `VoxelShape` block collisions and `BlockState` JSONs.
  - Data Components (since 1.20.5) and `ItemStackTemplate` (26.1+, when no world exists yet).
  - Data-driven worldgen (density functions, noise settings).
