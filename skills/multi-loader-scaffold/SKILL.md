---
name: multi-loader-scaffold
description: Create a new buildable Minecraft mod project (Fabric + NeoForge multi-loader, or a single loader) with live-resolved toolchain versions. Use when the user wants to start, bootstrap or template a new Minecraft mod.
---

# Scaffold a Minecraft Mod

The bundled template (`templates/multi-loader` in this plugin) is verified to build on Minecraft 26.3
with Gradle 9.9, Fabric Loom 1.19 and NeoForge ModDevGradle 2.0. It contains:

- A `common` module that every loader jar compiles in, plus an `IPlatformHelper` ServiceLoader bridge.
- `fabric` and `neoforge` modules whose metadata is expanded from `gradle.properties`.
- A Gradle wrapper, the foojay toolchain resolver (it downloads Java 25 when missing), and GitHub Actions CI.

## Steps

1. **Collect** the mod id (`^[a-z][a-z0-9_]{1,63}$`), display name, base package (e.g. `com.example`),
   author, license, loaders (`fabric`, `neoforge`) and Minecraft version. Default to the newest stable
   version (`umm_minecraft_versions`) and both loaders unless the user says otherwise.
2. **Create** the project:
   - With MCP: `umm_new_project { mod_id, destination, name, group, author, description, license, loaders, minecraft_version }`.
   - With the CLI: `node <plugin-root>/scripts/umm.mjs new <mod_id> --dest <dir> --name "<name>" --group <pkg> --loaders fabric,neoforge --mc <version> --json`.

   Versions are resolved live. Use `--offline` only when there is no network, then run `umm update` later.
3. **Read the notes** the tool returns. For example, before 26.1 Fabric switches to
   `net.fabricmc.fabric-loom-remap` with Mojang mappings. Older NeoForge may need `FMLEnvironment.production`.
4. **Verify**: `umm_validate`, then `./gradlew build` in the new folder. The first build downloads
   Minecraft and can take a few minutes.
5. **Initialise git** if the user wants it: `git init`, then commit. The template's `.gitignore`
   already excludes `build/`, `.gradle/` and `run/`.

## Resulting layout

```text
<mod_id>/
  gradle.properties          # ids, versions; single source of truth
  settings.gradle            # plugin versions from gradle.properties
  common/src/main/java/<pkg>/{Constants,CommonClass}.java, platform/...
  fabric/src/main/java/<pkg>/fabric/<Name>Fabric.java + fabric.mod.json
  neoforge/src/main/java/<pkg>/neoforge/<Name>NeoForge.java + neoforge.mods.toml
```

Forge is not part of the template. For a Forge-only mod, start from the official MDK at
<https://files.minecraftforge.net> and use `umm_versions` for the Forge and ForgeGradle versions.
