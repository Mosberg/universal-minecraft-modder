---
name: minecraft-mod-development
description: Plan, implement and verify Minecraft Java Edition mods on Fabric, NeoForge and Forge. Use for any Minecraft modding task in this workspace.
---

# Minecraft Mod Development

The canonical skills for this repository live in [`skills/`](../../../skills). Read
[`skills/minecraft-mod-development/SKILL.md`](../../../skills/minecraft-mod-development/SKILL.md) first.
It links to the scaffold, toolchain, mixin, content/datagen, crash-debugging and release skills.

The engine is available without any plugin install:

```sh
node scripts/umm.mjs info|validate|versions|outdated|update|new --json
node scripts/mcp-server.mjs        # MCP server over stdio
```

Do not bypass anti-cheat or DRM, cheat in multiplayer, distribute proprietary game files, or commit secrets.
