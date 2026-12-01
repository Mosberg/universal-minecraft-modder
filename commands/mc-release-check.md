---
description: Run the pre-release checklist for a Minecraft mod (no publishing)
argument-hint: [version]
---

Run the pre-flight from the `mod-release` skill for version `$ARGUMENTS` (or the current `mod_version`).
Do **not** publish or push anything.

1. `umm_validate`: there must be no errors.
2. `./gradlew clean build` through the project wrapper.
3. Inspect each jar in `*/build/libs/`. There must be no `${` left in the descriptors, no Minecraft
   classes, and the license file must be present.
4. Check that `mod_version` is bumped and that `CHANGELOG.md` has an entry.
5. Report a pass or fail checklist and the exact commands to publish once the user approves.
