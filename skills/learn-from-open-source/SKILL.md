---
name: learn-from-open-source
description: Find and read open-source Minecraft mods that already solve a problem (multiblocks, kinetic networks, NPC AI, worldgen, networking, recipe viewers, multi-loader layout, mixins) before designing your own, while respecting their licenses. Use when the user asks "how do other mods do X", wants a reference implementation, or a feature resembles a well-known mod.
---

# Learn from Open-Source Mods

A verified catalog of about 80 repositories ships with this plugin (`data/catalog.json`). It covers
loaders, build tools, templates and well-known content mods. Each entry has its license, star count,
last push, status and **what it is worth studying for**.

## Find references

- MCP: `umm_references { query, category?, loader?, recommended_only? }`, for example
  `{ "query": "multiblock" }` or `{ "category": "worldgen", "loader": "neoforge" }`.
- CLI: `node <plugin-root>/scripts/umm.mjs refs <query> [--category c] [--loader l] [--json]`.
- Human-readable list: `dev_docs/OPENSOURCE.md` (generated from the catalog).

Categories: `frameworks`, `build`, `templates`, `testing`, `performance`, `technology`, `magic`, `worldgen`,
`adventure`, `qol`, `creatures`, `servers`, `assets`, `collections`.

## Read effectively

1. **Match the version and loader first.** Pick the branch or tag for the user's Minecraft version.
   Default branches often target the newest release. A 1.20.1 Forge pattern can be wrong on 26.x NeoForge.
2. **Read narrowly.** Find the registration of the feature, its data or attachment types, its network
   payloads and its client renderer. Skip unrelated systems. Use GitHub code search
   (`repo:owner/name symbol`) or a shallow clone into a scratch folder, never into the user's project.
3. **Extract the pattern, not the code.** Summarise the design (classes, data flow, sync, tick
   strategy), then implement it in the user's style and package.
4. **Prefer active, recommended entries.** Archived and superseded entries (Starlight, Phosphor,
   Yarn, Refined Storage 1.x, BYG) are history only.

## Licenses (mandatory)

- Check `license` in the result. `custom`, `?` or none means it is all rights reserved until you have
  read the repo's license file.
- **MIT, Apache-2.0, BSD and CC0:** reuse is allowed with attribution and the license notice.
- **LGPL, GPL and MPL:** copying code brings obligations. The mod may need to adopt or be compatible
  with that license, and MPL applies per file. Prefer re-implementing from the described pattern.
- Never copy assets (textures, models, sounds) unless their license allows it explicitly.
- When you borrow code, add a comment with the source URL and license, and tell the user.

## Good starting points

| Need | Read |
| --- | --- |
| Common/loader split, ServiceLoader | MultiLoader-Template, Refined Storage 2, Botania |
| Multiblocks, machines | Mekanism, Immersive Engineering |
| Kinetic or moving structures | Create |
| Storage networks, large GUIs | Applied Energistics 2, Refined Storage 2 |
| NPC jobs and pathfinding | MineColonies, Occultism |
| Dimensions and structures | Twilight Forest, Bumblezone |
| Data-driven worldgen | Terralith, Tectonic, Biomes O' Plenty |
| Compatible mixins | Lithium, Sodium; MixinExtras docs |
| Recipe viewer plugins | JEI, EMI |
| Kotlin multi-loader, animation | Cobblemon (GitLab, MPL-2.0) |
