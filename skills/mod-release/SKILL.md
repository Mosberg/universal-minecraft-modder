---
name: mod-release
description: Prepare and publish a Minecraft mod release to Modrinth, CurseForge and GitHub, covering versioning, changelog, license, metadata, jar checks and CI publishing. Use when the user wants to release, publish, ship or tag a mod version.
---

# Release a Mod

## Pre-flight (all must pass)

1. `umm_validate` reports no errors. It also flags tokens committed in `gradle.properties`.
2. `./gradlew clean build` succeeds and the GameTests pass.
3. Check the jars in `*/build/libs/`:
   - The descriptor has expanded values. No `${...}` may be left in `fabric.mod.json` or `neoforge.mods.toml`.
   - The jar contains no Minecraft classes, `run/` content or `.gradle` files.
   - The `LICENSE_<modid>` file is present.
4. Bump `mod_version` (SemVer). Add a version-specific suffix if you publish per Minecraft version,
   e.g. `1.2.0+26.3`.
5. Update `CHANGELOG.md`: Added, Changed, Fixed. Call out breaking world or config changes.
6. The license is set in `gradle.properties` (`mod_license`) and a `LICENSE` file exists.

## Publishing

- **Manual:** upload each loader jar separately on Modrinth and CurseForge with the correct loader and
  game-version tags.
- **Automated (recommended):** use the `me.modmuss50.mod-publish-plugin` Gradle plugin, or the
  `Kir-Antipov/mc-publish` GitHub Action, triggered on tags.
  - Tokens come from CI secrets (`MODRINTH_TOKEN`, `CURSEFORGE_TOKEN`) or `~/.gradle/gradle.properties`.
    Never from the repo.
  - One publication per loader jar. Set `modLoaders`, `minecraftVersions` and `changelog`.
- Tag and push: `git tag v1.2.0 && git push --tags`. Create a GitHub release with the jars attached.

## Never

- Never upload Minecraft assets or code, or decompiled sources.
- Never publish a jar built from uncommitted changes. Tag the exact commit.
- Never publish without confirming with the user first. Publishing is public and hard to undo.
