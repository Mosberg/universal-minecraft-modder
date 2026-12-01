---
name: crash-debugging
description: Diagnose Minecraft mod build failures, launch crashes and runtime errors from Gradle output, latest.log and crash-reports. Use when a dev client or server crashes, a mod fails to load, a mixin fails to apply or a Gradle build fails.
---

# Crash and Failure Diagnosis

## Gather evidence (do not guess)

1. `umm_logs { path }` returns the newest `latest.log` tail and a crash report summary: description,
   suspected mods and the top of the exception. Without MCP, look in `<module>/run/logs/latest.log`,
   `<module>/run/<run>/logs/` and `crash-reports/`.
2. For Gradle failures, re-run the failing task with `--stacktrace` and read the first `Caused by`.
3. Record the exact Minecraft, loader and Java versions (`umm_project_info`).

## Known signatures

| Signature | Cause | Fix |
| --- | --- | --- |
| `UnsupportedClassVersionError (class file version 69.0)` | Game or Gradle runs on Java < 25 for 26.x | Use a JDK 25 toolchain or `umm.javaHome` |
| `Mixin apply failed ... InvalidInjectionException: found 0 targets` | Wrong method name or descriptor after a version bump | Re-target against current sources; use MixinExtras |
| `Attempted to load class ... for invalid dist DEDICATED_SERVER` | Client class referenced from common or server code | Move it to the client entrypoint or source set, or the mixin `"client"` list |
| `Duplicate mod id` / `Mod X has been loaded twice` | Common code packaged twice or a jar copied into `run/mods` | Use `compileOnly project(":common")` and clean `run/mods` |
| `No service implementation for ...IPlatformHelper` | Missing `META-INF/services/...IPlatformHelper` in a loader | Add the service file with the implementation FQCN |
| `Registry is already frozen` / `Unbound values in registry` | Registering outside the registration phase | Use `DeferredRegister` (NeoForge) or static-init registration (Fabric) |
| `Missing data pack ... recipe` / parse errors | Hand-written JSON drifted from the format | Regenerate with datagen |
| `ItemStack ... before world` (26.1+) | Static `new ItemStack(...)` | Create lazily, or use `ItemStackTemplate` |
| Fabric `Incompatible mods found` | `depends` ranges in `fabric.mod.json` | Align the loader, API and minecraft ranges |
| Gradle `Could not resolve` for loader artifacts | Wrong version for that Minecraft | `umm_versions`, then `umm_update_versions` |

## Debugging live

- The VS Code extension command **Universal Minecraft Modder: Debug Client** runs the task with
  `--debug-jvm` and attaches the Java debugger on port 5005.
- Add JVM args such as `-Dmixin.debug.export=true` or `-Dforge.logging.console.level=debug` per run
  in the build script.
- Reproduce in a fresh test world. Never test on the user's real saves (26.3 upgrades are one-way).

## Report

State the root cause with the log line that proves it, the fix, and the command that verified it.
