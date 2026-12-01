# Developer Docs

Background research, inventories and planning for Universal Minecraft Modder. Last reviewed
**2026-12-01**.

> For day-to-day use, start with the [root README](../README.md). The agent-facing guidance that is kept
> current lives in [`skills/`](../skills). Use the docs here for depth and context.

## Living documents

| Document | What it is |
| --- | --- |
| [OPENSOURCE.md](OPENSOURCE.md) | Verified catalog of open-source mods, loaders and tools to learn from. **Generated** from [`data/catalog.json`](../data/catalog.json). |
| [COMPONENTS.md](COMPONENTS.md) | Required, recommended and optional components, with the recommended 2026 stack |
| [ROADMAP.md](ROADMAP.md) | What has shipped, what comes next, and the non-goals |
| [TESTING.md](TESTING.md) | Testing guide: the toolkit's own tests, testing a mod from cheapest to most expensive, and automated playtesting with Baritone, LM Studio and RL |
| [BLUEPRINT.md](BLUEPRINT.md) | Automated in-game smoke tests with Baritone and a local VLM, expandable to RL |

## Knowledge base

Long-form research. Each file opens with a dated status banner listing the current toolchain
versions, and **Open Knowledge Base…** in VS Code opens them in preview.

| Article | Topic |
| --- | --- |
| [Mastering_Minecraft_Java_Modding_2026.md](knowledge-base/Mastering_Minecraft_Java_Modding_2026.md) | Eras (obfuscated vs. 26.x), loaders, Gradle toolchains, architecture across loaders, multi-loader engineering |
| [Minecraft_Modding_Inventory_Stack_Architecture.md](knowledge-base/Minecraft_Modding_Inventory_Stack_Architecture.md) | Condensed stack inventory and 26.x pitfalls |
| [Minecraft_26.3_Multi-Loader_Starter_Code_Blueprint.md](knowledge-base/Minecraft_26.3_Multi-Loader_Starter_Code_Blueprint.md) | Blueprint the bundled template follows |
| [Blockbench_LibreSprite_Asset_Pipeline_Notes.md](knowledge-base/Blockbench_LibreSprite_Asset_Pipeline_Notes.md) | Models, textures and animated textures |
| [Engineering_Infrastructure_and_Technical_Knowledge_Base.md](knowledge-base/Engineering_Infrastructure_and_Technical_Knowledge_Base.md) | Toolchain and infrastructure deep dive |
| [Architecture_and_Engineering_of_Modern_Game_Modding_Frameworks.md](knowledge-base/Architecture_and_Engineering_of_Modern_Game_Modding_Frameworks.md) | Cross-game modding: native hooking, managed runtimes, asset pipelines |
| [Production_Software_Engineering_Architecture_Blueprint_2026.md](knowledge-base/Production_Software_Engineering_Architecture_Blueprint_2026.md) | General production software stack (not Minecraft-specific) |

The `[cite: N]` markers in the research articles refer to the sources of the original research run.
Version numbers in the body text are minimums or were correct when researched. The banner at the top
of each article gives the current values.

## Study artifacts

Short summaries exported from study sessions, in [`studio-artifacts/`](studio-artifacts):
flashcards, a quiz, a guided view, mind maps, slides and an architecture infographic. They are
conceptual and not tied to versions. Yarn and Parchment appear in them as concepts, but on 26.1+ you
use Mojang names directly.

## Maintenance

- To regenerate the catalog doc, run `npm run catalog:refresh`. It needs `GITHUB_TOKEN` for the full
  rate limit. CI refreshes it monthly through `.github/workflows/catalog.yml`.
- `npm run docs:check` fails when `OPENSOURCE.md` and the catalog drift apart.
- When the toolchain moves, update the status banners and the stack table in `COMPONENTS.md`. The live
  values come from `node scripts/umm.mjs versions --mc <version>`.
