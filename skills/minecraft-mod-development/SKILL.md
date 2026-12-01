---
name: minecraft-mod-development
description: Plan, implement and verify Minecraft Java Edition mods on Fabric, NeoForge and Forge (single- or multi-loader Gradle projects). Use for any Minecraft modding task such as adding items, blocks, entities, mechanics, mixins, networking, data generation or GameTests, porting between versions or loaders, or fixing a mod build.
---

# Minecraft Mod Development

The umbrella workflow. Specialised skills cover the details:
`multi-loader-scaffold`, `minecraft-toolchains`, `mixins-and-access`, `content-and-datagen`,
`crash-debugging`, `mod-release` and `learn-from-open-source`.

## Tools you have

- **MCP server `minecraft-modder`** (bundled with this plugin):
  - `umm_project_info`: loaders, modules and exact Gradle task paths.
  - `umm_validate`: static checks.
  - `umm_versions` and `umm_outdated`: live toolchain versions.
  - `umm_update_versions`, `umm_new_project` and `umm_logs`.
  - `umm_references`: open-source mods that already solve a problem, with their licenses.
- **CLI** (same engine): `node <plugin-root>/scripts/umm.mjs <info|validate|versions|outdated|update|new> --json`.
  The plugin root is two folders above this file. In Claude Code it is `${CLAUDE_PLUGIN_ROOT}`.
- **Gradle wrapper** of the project: `./gradlew` or `.\gradlew.bat`. Never use a global `gradle`.

## Workflow

1. **Recon first.** Run `umm_project_info` (or read `gradle.properties`, `settings.gradle` and the loader
   descriptors). Record the Minecraft version, loader(s), Java version and module layout. Use the
   versions the project pins. Do not upgrade unless asked.
2. **Know the era.** Minecraft **26.1+ is unobfuscated** and needs Java 25. Minecraft **1.21.11 and
   older is obfuscated** and needs mappings. The APIs and build DSL differ: see `minecraft-toolchains`.
3. **Look for prior art.** For non-trivial systems, call `umm_references` to find mods that already
   implement the pattern. Read them for design, and respect their license.
4. **Plan in small slices.** Each slice should be registration + logic + assets/data + test, then build.
   Write the plan to `MODLOG.md` when the work spans sessions.
5. **Keep shared code loader-neutral.** In multi-loader projects, `common` must not import
   `net.fabricmc.*`, `net.neoforged.*` or `net.minecraftforge.*`. Put loader-specific behaviour
   behind `IPlatformHelper`/`Services` (ServiceLoader) or a small interface implemented per loader.
6. **Respect sides.** Client-only classes (rendering, screens, key bindings, `Minecraft.getInstance()`)
   must never load on a dedicated server. Use client entrypoints (`ClientModInitializer`, NeoForge
   `@Mod(value = MOD_ID, dist = Dist.CLIENT)` or client events) and keep them in client source sets.
7. **Verify, cheapest first:**
   1. `umm_validate`.
   2. `./gradlew build` (add `--configuration-cache` when the project enables it).
   3. Unit tests (`:common:test`) and GameTests (`runGameTestServer` / `runGametest`).
   4. Only then a dev client or server (`:fabric:runClient`, `:neoforge:runClient`).
      Read failures with `umm_logs`.
8. **Report honestly.** Say what was built, which tasks ran and their result. If a step was not run,
   say so.

## Loader cheat sheet

| | Fabric | NeoForge | Forge |
| --- | --- | --- | --- |
| Descriptor | `fabric.mod.json` | `META-INF/neoforge.mods.toml` | `META-INF/mods.toml` |
| Entry | `ModInitializer` (+ `ClientModInitializer`) | `@Mod(MOD_ID)` class, ctor `(IEventBus modBus, ModContainer)` | `@Mod(MOD_ID)` + `FMLJavaModLoadingContext` |
| Registries | `Registry.register(BuiltInRegistries.X, id, obj)` | `DeferredRegister` + `DeferredHolder`, registered on the mod bus | `DeferredRegister` + `RegistryObject` |
| Events | callback interfaces (`ServerTickEvents...`) | `NeoForge.EVENT_BUS` (game) and mod bus, `@EventBusSubscriber` | `MinecraftForge.EVENT_BUS` + mod bus |
| Networking | `PayloadTypeRegistry` + `CustomPacketPayload` + `StreamCodec` | `RegisterPayloadHandlersEvent` + `PayloadRegistrar` | `SimpleChannel` (older) |
| Access | access widener / class tweaker | `accesstransformer.cfg` | `accesstransformer.cfg` |
| Data gen | `fabric-data-generation-api`, `runDatagen` | `GatherDataEvent.Client/Server`, `runData`/`runClientData` | `GatherDataEvent`, `runData` |

Mod ids must match `^[a-z][a-z0-9_]{1,63}$`. Dashes break NeoForge and Forge. Use the same id on every loader.

## Boundaries

- Do not bypass anti-cheat, DRM or server protections, and do not build multiplayer cheats.
- Do not commit or redistribute Minecraft code, decompiled sources or assets. Reading decompiled
  vanilla code locally to understand it is fine.
- Keep tokens (Modrinth, CurseForge, GitHub) in `~/.gradle/gradle.properties` or CI secrets.
  Never put them in the project.
