---
description: Scaffold a new multi-loader Minecraft mod (Fabric + NeoForge) with live-resolved versions
argument-hint: <mod_id> [name] [--mc 26.3] [--loaders fabric,neoforge] [--dest dir]
---

Create a new Minecraft mod project using the `multi-loader-scaffold` skill.

Arguments: $ARGUMENTS

1. Work out the mod id, display name, base package, author, Minecraft version (default: the newest
   stable from `umm_minecraft_versions`) and loaders (default: fabric and neoforge) from the arguments.
   Ask only for what is missing and cannot be defaulted sensibly.
2. Call `umm_new_project`, or fall back to `node "${CLAUDE_PLUGIN_ROOT}/scripts/umm.mjs" new ... --json`.
3. Run `umm_validate` on the new folder and summarise the result.
4. Offer to run the first `./gradlew build`. The first build downloads Minecraft and takes a few minutes.
