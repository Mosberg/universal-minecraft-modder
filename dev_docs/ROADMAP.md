# Roadmap

Status as of **2026-12-01**. Shipped items are in the [CHANGELOG](../CHANGELOG.md). The research article
that used to live in this file is now
[knowledge-base/Mastering_Minecraft_Java_Modding_2026.md](knowledge-base/Mastering_Minecraft_Java_Modding_2026.md).

## Shipped in 0.2.0

- [x] Agent plugin marketplace (`.claude-plugin/`) for Claude Code and GitHub Copilot: 8 skills, 3 agents,
      5 commands and an MCP server
- [x] Shared engine (`scripts/lib`), `umm` CLI and a dependency-free MCP server with 9 tools
- [x] Mod Studio webview with Home, Create, Versions, Health, Explore and AI & Docs tabs
- [x] Live version resolution for Gradle, Loom, Fabric Loader/API, NeoForge/MDG and Forge/ForgeGradle
- [x] Static validator surfaced in the Problems panel
- [x] Multi-loader template verified on Minecraft 26.3 (Fabric + NeoForge), with a legacy path for
      Minecraft before 26.1
- [x] Verified open-source catalog (`data/catalog.json`), refreshed monthly by CI

## Next (0.3)

- [ ] **GameTest and datagen in the template**: a sample block, a NeoForge `GatherDataEvent.Client`
      provider, a Fabric `fabric-datagen` entrypoint, and a `@GameTest` asserting placement and light level
- [ ] **Publishing in the template**: opt-in `mod-publish-plugin` with Modrinth and CurseForge tokens
      from CI secrets, plus a tag-triggered release workflow
- [ ] **Forge module option** in the wizard (ForgeGradle 7) once its 26.x DSL has been verified by a build
- [ ] **Version catalogs**: optional `gradle/libs.versions.toml` output, with `umm update` support for catalogs
- [ ] **Extension integration tests** with `@vscode/test-electron` covering activation, commands,
      task creation and webview messages

## Later

- [ ] Multi-version builds with Stonecutter (a wizard option, plus `umm` support for version matrices)
- [ ] Mixin target assistance: validate `method`/`at` targets against the decompiled sources of the
      pinned version
- [ ] Asset helpers: Blockbench model and texture checks, and `.mcmeta` animation validation
- [ ] Crash report knowledge base: match signatures against known issues and catalog references
- [ ] Publish the extension to the VS Code Marketplace and Open VSX

## Non-goals

- Anti-cheat or DRM bypasses, multiplayer cheats, and redistributing Minecraft code or assets.
- Replacing loader documentation. The toolkit links to official docs and keeps its own guidance short
  and verified.
