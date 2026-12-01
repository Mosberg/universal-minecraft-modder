---
name: minecraft-toolchains
description: Minecraft version eras, Java requirements, Gradle plugins (Fabric Loom, NeoForge ModDevGradle, ForgeGradle) and how to upgrade or port a mod between Minecraft versions, including the 26.1 unobfuscation migration. Use when changing versions, fixing Gradle/Loom/MDG errors, or porting.
---

# Minecraft Toolchains and Upgrades

## Eras

| Minecraft | Java | Obfuscated? | Fabric Loom | NeoForge |
| --- | --- | --- | --- | --- |
| 1.20.1 to 1.20.4 | 17 | yes (Mojang, Parchment or Yarn mappings) | `fabric-loom` (remap) | NeoForge has little 1.20.1 presence; Forge dominates |
| 1.20.5 to 1.21.11 | 21 | yes. 1.21.11 is the last obfuscated release | `net.fabricmc.fabric-loom-remap` | MDG 2.x, `neoforge.mods.toml` |
| 26.1, 26.2, 26.3 (Game Drops) | **25** | **no**: Mojang names at runtime | `net.fabricmc.fabric-loom` 1.15+, Gradle 9.4+ | MDG 2.0.134+, Gradle 9.1+ |

New version scheme: `26.3` means 2026, third drop. A third number is a hotfix.

Never guess version numbers. Call `umm_versions { minecraft_version }` or
`umm.mjs versions --mc <v> --json`. It queries Fabric meta, Modrinth, maven.neoforged.net,
the Forge promotions and services.gradle.org.

## Fabric on 26.1+ (unobfuscated)

- Plugin id `net.fabricmc.fabric-loom`. **Remove** the `mappings ...` line. Keeping
  `loom.officialMojangMappings()` fails with "Failed to find official mojang mappings".
- Use `implementation` and `compileOnly`, not `modImplementation` or `modCompileOnly`. Use `jar`, not `remapJar`.
- Yarn is no longer supported. Migrate Yarn names **on 1.21.11 first**:
  `./gradlew migrateMappings --mappings "net.minecraft:mappings:1.21.11"`, copy `remappedSrc` back,
  then fix mixin targets, access widener entries and reflection strings by hand.
- Fabric API 26.1 renames: `ItemGroupEvents` became `CreativeModeTabEvents`, `ColorProviderRegistry`
  became `BlockColorRegistry`, `HudRenderCallback` became `HudElementRegistry`, and the dependency id
  `fabric` became `fabric-api`.

## Notable 26.x game changes

- 26.1: `ItemStack` cannot be created before a world loads. Many APIs return the immutable
  `ItemStackTemplate`. The chunk render layer is chosen automatically from texture alpha. World
  folders moved to `dimensions/minecraft/...`. Villager trades became data driven.
- 26.2: an optional Vulkan backend. Raw OpenGL calls are unsupported, so render through Blaze3D.
- 26.3: world upgrades are one-way, and the whitelist is on by default in new `server.properties`.

## NeoForge ModDevGradle

```groovy
plugins { id "net.neoforged.moddev" version "<moddev_version>" }
neoForge {
    version = neoforge_version          // e.g. 26.3.0.118 ; 1.21.1 -> 21.1.x
    runs {
        client { client() }
        server { server() }
        data { clientData() }           // 1.21.4+: clientData()/serverData(); older: data()
        gameTestServer { type = "gameTestServer" }
    }
    mods { "${mod_id}" { sourceSet(sourceSets.main) } }
}
```

Dependencies bundled with `jarJar(...)` also need `additionalRuntimeClasspath` for dev runs.

## Upgrading safely

1. Commit first. Bump one axis at a time: Gradle wrapper, then plugins, then Minecraft.
2. `umm_outdated` shows drift. `umm_update_versions` writes `gradle.properties` and the wrapper.
3. Run `./gradlew build --refresh-dependencies` after plugin bumps or a corrupted Loom cache.
4. Fix compile errors from the changelog or migration primer of each loader. Do not mass-rename blindly.
5. Re-run `umm_validate`, the build, GameTests and one dev client launch.

## Common Gradle failures

| Symptom | Fix |
| --- | --- |
| `UnsupportedClassVersionError ... 69.0` | Run Gradle and the game on Java 25 (26.x). Set `java.toolchain` and the JDK in your IDE. |
| Configuration cache "references a Gradle script object" | Capture values into local `def` variables before `doLast`, `rename` or `expand` closures. |
| `Plugin [id: ...] was not found` | Check the `pluginManagement` repositories (Fabric and NeoForged mavens) and the plugin id for the era. |
| Loom "Failed to find official mojang mappings" on 26.x | Remove the `mappings` line. |
| Duplicate classes between common and loader | Loader modules should `compileOnly project(":common")` and compile common sources, not use `implementation`. |
