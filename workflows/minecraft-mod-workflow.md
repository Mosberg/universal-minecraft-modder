# Minecraft Mod AI Workflow

A five-step loop for building Minecraft Java mods with an AI agent, or by hand, using this toolkit.
Updated 2026-12-01. Every step names the command or tool that does the work.

## 1. Reconnaissance

- Pin the facts: Minecraft version, loaders, Java and Gradle versions, and the module layout.
  - Agent: `umm_project_info`. CLI: `node scripts/umm.mjs info`. VS Code: the Mod Studio **Home** tab.
- Know the era. **26.1+** is unobfuscated and needs Java 25, with Mojang names and no mappings.
  **1.21.11 and older** are obfuscated, with Java 21 (17 for 1.20.4 and older), and need mappings.
- Separate client-only, server-only and shared code before writing anything.
- Look for prior art: `umm_references <topic>`, or the **Explore** tab. Read for design and respect
  licenses.

## 2. Plan

- Record milestones in `MODLOG.md` when the work spans sessions.
- Slice features vertically: registration, then logic, then assets and data, then tests. Each slice must
  build.
- Prefer headless verification (unit tests, GameTests) over launching the client.
- For bigger features, ask the `minecraft-mod-architect` agent for a design first.

## 3. Implement

- Keep `common` loader-neutral. Loader specifics go behind `IPlatformHelper`/`Services`.
- Prefer loader events and APIs, then MixinExtras injectors. Avoid `@Redirect` and `@Overwrite`.
- Generate JSON with datagen instead of writing it by hand.
- Pin every version in `gradle.properties`. Use `umm_versions` and never guess.

## 4. Verify (cheapest first)

1. `umm_validate`, or the **Health** tab / Problems panel.
2. `gradlew build`. In VS Code, **Minecraft: Build** (`Ctrl+Alt+M B`).
3. `:common:test` and GameTests (**Minecraft: Run Game Tests**).
4. Data generation, then check the diff.
5. A dev client or server in a fresh test world (**Run Client** / **Debug Client**). Read failures with
   `umm_logs` or **Open Latest Crash Report**.

Never test on real saves: 26.3 world upgrades are one-way.

## 5. Publish

- `/mc-release-check`: validation, a clean build, and jar inspection (no `${…}` left, no Minecraft
  classes, license included).
- Bump `mod_version`, update the changelog, and tag the commit.
- Publish per loader jar with mod-publish-plugin or mc-publish, using tokens from CI secrets. Always
  confirm with a human before publishing.

## Boundaries

No anti-cheat or DRM bypasses, no multiplayer cheats, no redistribution of Minecraft code or assets,
and no secrets in the repository.
