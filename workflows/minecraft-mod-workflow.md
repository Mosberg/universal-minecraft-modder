# Minecraft Mod AI Workflow

## 1. Reconnaissance

- Confirm Minecraft version, loader, Java/Gradle versions, and mappings.
- Separate client-only, server-only, and shared code.
- Inspect existing loader templates and reference mods locally.

## 2. Plan

- Record milestones in `MODLOG.md`.
- Break content into registrations, logic, assets, data, tests, and packaging.
- Prefer synthetic/headless tests before live-client verification.

## 3. Implement

- Make small loader-isolated changes.
- Add service or platform abstraction for shared code.
- Keep data generation and runtime registration deterministic.

## 4. Verify

- Run `gradlew build --configuration-cache`.
- Run GameTests and datagen.
- Launch client/server only in owned private environments.
- Capture logs and verify crash-free startup and required behavior.

## 5. Publish

- Run license, secret, and game-file checks.
- Increment the mod version.
- Package loader-specific artifacts and release notes.
