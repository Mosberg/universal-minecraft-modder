# Bring your AI agent

This repository is also an **agent plugin marketplace** (`.claude-plugin/marketplace.json`).

**Claude Code**

```text
/plugin marketplace add Mosberg/universal-minecraft-modder
/plugin install universal-minecraft-modder@universal-minecraft-modder
```

**GitHub Copilot CLI**

```text
copilot plugin marketplace add Mosberg/universal-minecraft-modder
copilot plugin install universal-minecraft-modder@universal-minecraft-modder
```

You get:

- 8 skills: workflow, scaffold, toolchains, mixins, content/datagen, crashes, release and learning from open-source mods.
- 3 agents: architect, reviewer and crash doctor.
- Slash commands: `/mc-new`, `/mc-validate`, `/mc-versions`, `/mc-crash` and `/mc-release-check`.
- The `minecraft-modder` MCP server.

In VS Code, Copilot agent mode gets the same MCP tools from this extension without any setup
(`umm.mcp.enabled`).
