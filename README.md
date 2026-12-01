# Universal Minecraft Modder

VS Code toolkit and plugin pack for Minecraft Java Edition modding across Fabric, NeoForge, and Forge. It combines project scaffolding, Gradle automation, AI workflow guidance, snippets, validation tasks, and CI-ready project templates.

## Included

- VS Code commands and tasks for build, client, server, datagen, tests, and validation
- Multi-loader starter template
- Minecraft Java and Fabric/NeoForge snippets
- AI-assisted mod workflow and safety boundaries
- GitHub Actions build template
- Knowledge and plugin skill definitions

## Development

```powershell
npm install
npm run typecheck
npm run build
npm test
```

Press `F5` in VS Code to launch the Extension Development Host.

## Commands

- **Universal Minecraft Modder: New Multi-Loader Project**
- **Universal Minecraft Modder: Build**
- **Universal Minecraft Modder: Run Client**
- **Universal Minecraft Modder: Run Server**
- **Universal Minecraft Modder: Run Data Generation**
- **Universal Minecraft Modder: Run Game Tests**
- **Universal Minecraft Modder: Validate Project**
- **Universal Minecraft Modder: Open AI Workflow**

## Scope

This toolkit supports legitimate mod development in owned game installations and private/single-player testing. It does not provide anti-cheat bypass, DRM bypass, multiplayer cheating, or decompiled/proprietary asset distribution.

## VS Code Profile

The repository includes a portable profile at [Universal-Minecraft-Modder.code-profile](Universal-Minecraft-Modder.code-profile).

To use it:

1. Run `scripts\install-profile.ps1` to install the recommended extensions.
2. Open the Command Palette.
3. Run **Profiles: Import Profile...**.
4. Select `Universal-Minecraft-Modder.code-profile`.
5. Create the profile and enable the listed extensions.

The profile includes Java, Gradle, Minecraft Workbench, GitHub, Git, debugging/testing, Markdown/YAML/TOML, formatting, PowerShell, WSL, Docker, Python, and MCP-compatible AI tooling configuration.
