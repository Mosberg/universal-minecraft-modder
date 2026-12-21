# Developer Docs

<!-- AUTO:stats -->
![Minecraft: 26.4.1](https://img.shields.io/badge/Minecraft-26.4.1-62B47A?style=flat-square)
![Java: 25](https://img.shields.io/badge/Java-25-E76F00?style=flat-square)
![verified: 2026-12-21](https://img.shields.io/badge/verified-2026--12--21-blue?style=flat-square)
![docs: 38](https://img.shields.io/badge/docs-38-informational?style=flat-square)
![skills: 8](https://img.shields.io/badge/skills-8-8A2BE2?style=flat-square)
![MCP tools: 11](https://img.shields.io/badge/MCP%20tools-11-8A2BE2?style=flat-square)
![catalog: 90 active / 98](https://img.shields.io/badge/catalog-90%20active%20%2F%2098-success?style=flat-square)
![backlog: 8 open · 34 done](https://img.shields.io/badge/backlog-8%20open%20%C2%B7%2034%20done-orange?style=flat-square)
<!-- /AUTO:stats -->

Everything behind **Universal Minecraft Modder**: architecture, testing, components, the open-source catalog,
planning and long-form research. Start at the [root README](../README.md) for installation and daily use.
The agent-facing guidance that stays current is in [`skills/`](../skills).

> [!TIP]
> These docs are also published as a searchable site at
> **[mosberg.github.io/universal-minecraft-modder](https://mosberg.github.io/universal-minecraft-modder/)** and as the
> [GitHub wiki](https://github.com/Mosberg/universal-minecraft-modder/wiki). Both are generated from this folder.

## Mod Studio at a glance

| Home | Create | Explore |
| --- | --- | --- |
| ![Mod Studio Home tab: project card, quick actions and per-loader run buttons](assets/screenshots/studio-home.png) | ![Mod Studio Create tab: new-project wizard with live version preview](assets/screenshots/studio-create.png) | ![Mod Studio Explore tab: searchable open-source catalog](assets/screenshots/studio-explore.png) |

| Versions | Health | AI & Docs |
| --- | --- | --- |
| ![Mod Studio Versions tab: pinned vs latest toolchain](assets/screenshots/studio-versions.png) | ![Mod Studio Health tab: validation results](assets/screenshots/studio-health.png) | ![Mod Studio AI & Docs tab: plugin install and MCP config](assets/screenshots/studio-ai.png) |

_Screenshots are rendered from the real webview code by `npm run docs:screenshots`._

## How the docs fit together

```mermaid
flowchart TB
    subgraph data["data/ (sources of truth)"]
        B[backlog.json]
        C[catalog.json]
        V[versions.json]
        D[docs.json]
    end
    G[scripts/update-docs.mjs]
    B --> G
    C --> G
    V --> G
    D --> G
    P[package.json · skills · agents · commands · MCP tools] --> G
    G --> TODO[TODO / MISSING / PLAN]
    G --> OS[OPENSOURCE]
    G --> RM[README tables]
    G --> BN[status banners]
    G --> HUB[this index]
    G --> SITE[GitHub Pages site]
    G --> WIKI[GitHub wiki]
```

## Index

<!-- AUTO:index -->
### Start

| Document | What it is |
| --- | --- |
| [Home](../README.md) | Overview, install, commands, settings and CLI. |
| [AI Mod Workflow](../workflows/minecraft-mod-workflow.md) | Recon → plan → implement → verify → publish loop. |
| [Changelog](../CHANGELOG.md) | Release notes. |

### Developer Docs

| Document | What it is |
| --- | --- |
| [Developer Docs Hub](README.md) | Index of everything in dev_docs. |
| [Architecture](ARCHITECTURE.md) | How the engine, extension, CLI, MCP server and plugin fit together. |
| [Testing Guide](TESTING.md) | Toolkit tests, the cheapest-first mod testing ladder, automated playtesting. |
| [Component Inventory](COMPONENTS.md) | Required, recommended and optional components with the 2026 stack. |
| [Open-Source Catalog](OPENSOURCE.md) | Verified open-source mods, loaders and tools to learn from (generated). |
| [Docs Automation](DOCS_AUTOMATION.md) | How the docs, site, wiki and screenshots are generated and kept current. |

### Planning

| Document | What it is |
| --- | --- |
| [Plan](PLAN.md) | Milestones, sequencing and acceptance criteria. |
| [TODO](TODO.md) | Actionable checklist by milestone (generated). |
| [Gap Analysis](MISSING.md) | What the docs describe that is not implemented yet, by source (generated). |
| [Roadmap](ROADMAP.md) | Shipped, next and non-goals. |

### Designs

| Document | What it is |
| --- | --- |
| [Smoke-Test Blueprint](BLUEPRINT.md) | Baritone + local VLM smoke tests, expandable to RL. |
| [RL + VLM/LLM + Baritone](Minecraft_Reinforcement_Learning_VLM_LLM_Baritone.md) | Hardware-matched hierarchical RL, VLM/LLM planning and Baritone execution stack. |
| [Local Asset Generation & QA](local-asset-generation/README.md) | Index of the local asset and QA pipeline series. |
| [Asset Generation Guide](local-asset-generation/asset-generation-guide.md) | Tool matrix, pipelines, port and GPU hygiene. |
| [Texture QA Automation](local-asset-generation/texture-qa-automation-pipeline.md) | ComfyUI textures, FFmpeg clips, Blender and Blockbench previews. |
| [Texture QA Pipeline](local-asset-generation/texture-qa-pipeline.md) | Frame capture, LibreSprite batch export, unified QA script. |
| [Automation Harness](local-asset-generation/automation-harness.md) | Log watchdog, smoke runner, Gymnasium environment. |

### Knowledge Base

| Document | What it is |
| --- | --- |
| [Mastering Minecraft Java Modding (2026)](knowledge-base/Mastering_Minecraft_Java_Modding_2026.md) | Eras, loaders, toolchains, architecture across loaders. |
| [Engineering Infrastructure](knowledge-base/Engineering_Infrastructure_and_Technical_Knowledge_Base.md) | Toolchain inventory and topic deep dives (1.21-era samples). |
| [Stack Inventory](knowledge-base/Minecraft_Modding_Inventory_Stack_Architecture.md) | Condensed stack inventory and 26.x pitfalls. |
| [26.3 Starter Blueprint](knowledge-base/Minecraft_26.3_Multi-Loader_Starter_Code_Blueprint.md) | The blueprint the template follows. |
| [Blockbench & LibreSprite Notes](knowledge-base/Blockbench_LibreSprite_Asset_Pipeline_Notes.md) | Model and texture layout, animated textures. |
| [Game Modding Frameworks](knowledge-base/Architecture_and_Engineering_of_Modern_Game_Modding_Frameworks.md) | Cross-game hooking and runtimes (background). |
| [Production Software Blueprint](knowledge-base/Production_Software_Engineering_Architecture_Blueprint_2026.md) | General web/SaaS stack (background). |

### Study Artifacts

| Document | What it is |
| --- | --- |
| [Game Modding Flashcards](studio-artifacts/01_game_modding_flashcards.md) | Flashcard topics. |
| [Software Engineering Quiz](studio-artifacts/02_software_engineering_quiz.md) | Quiz sections. |
| [Frameworks Guided View](studio-artifacts/03_engineering_modern_game_modding_frameworks_guided_view.md) | Guided tour summary. |
| [Minecraft Modding Mindmap](studio-artifacts/04_minecraft_modding_mindmap.md) | Mappings, class loading, bytecode, registries. |
| [Managed Runtime Hooking Slides](studio-artifacts/05_managed_runtime_hooking_workflow_slides.md) | Slide outline. |
| [Architecture Infographic](studio-artifacts/06_game_modding_architecture_diagram_infographic.md) | Layered modding architecture. |
| [Universal Minecraft Modder Mindmap](studio-artifacts/07_minecraft_mindmap.md) | Ecosystem view. |

### Project

| Document | What it is |
| --- | --- |
| [Contributing](../CONTRIBUTING.md) | Layout, scripts and conventions. |
| [Security](../SECURITY.md) | Reporting vulnerabilities. |
| [VS Code Profile](../PROFILE.md) | Recommended extensions and settings. |
| [Template README](../templates/multi-loader/README.md) | What a scaffolded mod contains. |
<!-- /AUTO:index -->

## Conventions

- **Dates.** Version-specific claims carry a date. The status banners are regenerated from
  [`data/versions.json`](../data/versions.json), which a weekly workflow refreshes.
- **Generated content.** Generated content sits between `<!-- AUTO:… -->` markers, or the whole file says
  it is generated. Don't edit it by hand; [DOCS_AUTOMATION.md](DOCS_AUTOMATION.md) explains how.
- **Citations.** `[cite: N]` markers in the research articles refer to their own reference lists.
- **New docs.** Register every new file in [`data/docs.json`](../data/docs.json). `npm run docs:check`
  fails when a file is missing from it.
