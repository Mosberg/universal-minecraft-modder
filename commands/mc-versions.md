---
description: Show the latest loader and Gradle versions for a Minecraft version, or update the current project
argument-hint: [minecraft version | update]
---

Arguments: $ARGUMENTS

- If the argument is a Minecraft version (e.g. `26.3`, `1.21.1`), call `umm_versions` and show a table
  of Gradle, Fabric Loom, Fabric Loader, Fabric API, ModDevGradle, NeoForge, Forge and ForgeGradle.
- If it is `update`, call `umm_outdated` for the current project, show what would change, ask for
  confirmation, then call `umm_update_versions` and run `./gradlew build --refresh-dependencies`.
- With no argument, run `umm_outdated` for the current project.
