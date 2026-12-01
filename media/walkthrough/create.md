# Create a mod

**Minecraft: New Mod Project…** opens the **Create** tab of Mod Studio.

- Pick a name. The mod id, package and entry point class names follow automatically.
- Choose a Minecraft version (snapshots are optional) and the loaders: Fabric, NeoForge or both.
- Gradle, Fabric Loom, Fabric Loader, Fabric API, NeoForge and ModDevGradle versions are resolved live
  from the official sources.

The result is a buildable multi-loader project:

```text
common/    loader-neutral code + IPlatformHelper (ServiceLoader)
fabric/    Fabric entry point, fabric.mod.json
neoforge/  @Mod class, neoforge.mods.toml
```

Every id, name and version lives in `gradle.properties`.
