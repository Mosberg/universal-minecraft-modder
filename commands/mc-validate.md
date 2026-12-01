---
description: Validate the current Minecraft mod project and fix what is safe to fix
argument-hint: [project path]
---

Validate the Minecraft mod project at `$ARGUMENTS` (default: the current directory).

1. Call `umm_validate`, or fall back to `node "${CLAUDE_PLUGIN_ROOT}/scripts/umm.mjs" validate $ARGUMENTS --json`.
2. Group the issues by severity. For each error, explain the cause in one line and propose the fix.
3. Apply fixes that are mechanical and low-risk, such as a missing lang folder, a wrong mod id
   literal, a missing service file or a 26.x Loom configuration rename. Ask before anything else.
4. Re-run validation and report the before and after counts.
