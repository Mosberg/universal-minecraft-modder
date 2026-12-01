# Plan

![Planning](https://img.shields.io/badge/planning-data--driven-blue?style=flat-square)
![Source](https://img.shields.io/badge/source-data%2Fbacklog.json-informational?style=flat-square)

How the gaps in [MISSING.md](MISSING.md) turn into releases. The milestone tables and the "next up" list
are generated from [`data/backlog.json`](../data/backlog.json). The strategy text is written by hand.

## Milestones

<!-- AUTO:roadmap-flow -->
```mermaid
flowchart LR
    M0["0.3: Template depth<br/>9 open"]
    M1["0.4: Release & quality tooling<br/>8 open"]
    M0 --> M1
    M2["0.5: Local QA harness<br/>3 open"]
    M1 --> M2
    M3["1.0: Multi-version & distribution<br/>5 open"]
    M2 --> M3
    M4["Later: Later / research<br/>8 open"]
    M3 --> M4
```
<!-- /AUTO:roadmap-flow -->

<!-- AUTO:milestones -->
| Milestone | Theme | Goal | Done | Progress |
| --- | --- | --- | --- | --- |
| **0.3** | Template depth | The template demonstrates every core pattern the docs teach: content, datagen, GameTests, config, networking and attachments, all verified by a real build. | 2/11 | ![progress: 18%](https://img.shields.io/badge/progress-18%25-yellow?style=flat-square) |
| **0.4** | Release & quality tooling | Shipping a mod is safe and one command away: publish checks, publishing, formatting and asset validation. | 0/8 | ![progress: 0%](https://img.shields.io/badge/progress-0%25-lightgrey?style=flat-square) |
| **0.5** | Local QA harness | The Baritone + LM Studio + asset-pipeline designs from the docs become a runnable, tested harness. | 0/3 | ![progress: 0%](https://img.shields.io/badge/progress-0%25-lightgrey?style=flat-square) |
| **1.0** | Multi-version & distribution | Multi-version builds, Forge and legacy targets, and the extension on the VS Code Marketplace and Open VSX. | 0/5 | ![progress: 0%](https://img.shields.io/badge/progress-0%25-lightgrey?style=flat-square) |
| **later** | Later / research | Valuable but large or speculative work. | 0/8 | ![progress: 0%](https://img.shields.io/badge/progress-0%25-lightgrey?style=flat-square) |
<!-- /AUTO:milestones -->

## Next up (open P1 items)

<!-- AUTO:next-up -->
1. `T-01` **Sample content: crystal lamp block, item and sword** (milestone 0.3) — common/ declares content behind a small registration interface
1. `T-02` **Data generation for both loaders** (milestone 0.3) — Fabric `fabric-datagen` entrypoint + `fabricApi.configureDataGeneration`
1. `T-03` **GameTest verifying placement and light level ≥ 12** (milestone 0.3) — `runGameTestServer` passes headlessly
1. `T-08` **Opt-in publishing (mod-publish-plugin + tag release workflow)** (milestone 0.4) — `publishMods` configured per loader jar, disabled unless tokens exist
1. `E-01` **`umm publish-check`: release hygiene scanner** (milestone 0.4) — Scans git index for game jars, decompiled dumps, saves, logs and tokens
<!-- /AUTO:next-up -->

## Strategy

### 0.3: Template depth

The docs teach patterns that the template doesn't show yet. Close that gap first, because everything
else (agents, validation, tests) gets better once there is real content to work on.

1. **Content before tooling.** Land the crystal-lamp content (T-01) first. Datagen (T-02) and the
   GameTest (T-03) both depend on it.
2. **Every pattern compiles.** Each sample (config, networking, attachments) must build on both
   loaders in the template CI job. The docs errata (D-01, D-02) are fixed by pointing at those
   compiling samples, not by editing prose alone.
3. **Keep the template minimal by default.** Samples live in a clearly named package (`example/`),
   and the wizard can leave them out.

### 0.4: Release and quality tooling

1. `umm publish-check` (E-01) is the gate that every release path uses: the CLI, MCP, Studio and the
   template's release workflow (T-08).
2. Asset validation (E-02) and the crash-signature data (E-04) extend the validator and `umm_logs`.
   Neither adds a new surface.

### 0.5: Local QA harness

The Python harness (H-01 to H-04) is a separate package in `tools/qa-harness/`, tested against a
fake bridge in CI. The Java bridge (H-02) is an opt-in, dev-only template module. E-01 verifies that
it never ships in release jars.

### 1.0: Multi-version and distribution

Stonecutter (T-14), the Forge module (T-12) and version catalogs (T-10) change the template's shape,
so they land together behind wizard options. After that comes Marketplace and Open VSX publishing (X-01).

## Principles

- **Verify, don't assume.** An item is done when its acceptance criteria pass in CI, not when code
  exists.
- **One source of truth.** Planning data lives in `data/backlog.json`, and the docs are generated from it.
- **Scope.** Minecraft Java only. Cross-game and web-stack material is background reading (OOS items).

## Tooling notes

- **Docs site.** It uses MkDocs Material 9.8 (`requirements-docs.txt`). Material for MkDocs reaches **end of
  life on May 5, 2027**. Its maintained successor, [Zensical](https://github.com/zensical/zensical), reads the
  same `mkdocs.yml`. Migrate before that date (backlog item X-02).
- **Screenshots.** They come from the real webview code, rendered in headless Chrome or Edge. Recording
  the full VS Code editor is tracked as D-05.
