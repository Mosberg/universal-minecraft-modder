---
description: Diagnose the latest Minecraft dev-run crash or build failure
argument-hint: [extra context]
---

Use the `minecraft-crash-doctor` approach and the `crash-debugging` skill.

Context from the user: $ARGUMENTS

1. Call `umm_logs` and `umm_project_info` for the current project.
2. Quote the decisive lines and name the root cause with `file:line`.
3. Propose the minimal fix. Apply it if it is clearly safe, then tell the user which task to re-run,
   or re-run it yourself if a terminal is available.
