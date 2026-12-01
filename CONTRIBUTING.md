# Contributing

Thanks for helping make Minecraft modding easier. This repository contains a VS Code extension, an
agent plugin pack and a Node engine that both of them share.

## Setup

```sh
npm ci
npm test        # typecheck, plugin lint, catalog doc check, unit tests, bundle
```

Requirements: Node.js 20+ (CI uses the current LTS). Building the template also needs JDK 25.

| Task | Command |
| --- | --- |
| Run the extension | Press `F5` and pick **Run Extension (template workspace)** |
| Rebuild on change | `npm run watch` |
| Integration tests in real VS Code | `npm run test:integration`. Set `UMM_IT_JAVA_HOME` to a JDK 25 to include the Gradle run. |
| Package a VSIX | `npm run package` |
| Try the CLI | `node scripts/umm.mjs help` |
| Try the MCP server | `node scripts/mcp-server.mjs`, then speak JSON-RPC over stdio |

## Layout

| Path | Contents |
| --- | --- |
| `scripts/lib/` | Shared engine (plain ESM, no dependencies): project detection, versions, validation, scaffolding, logs, catalog |
| `scripts/umm.mjs`, `scripts/mcp-server.mjs` | CLI and MCP server |
| `src/` | VS Code extension (TypeScript, bundled by esbuild) |
| `media/` | Mod Studio webview (`studio.js`, `studio.css`) and walkthrough pages |
| `templates/multi-loader/` | Project template. **It must stay buildable.** |
| `.claude-plugin/`, `skills/`, `agents/`, `commands/` | Agent plugin pack |
| `data/catalog.json` | Open-source catalog; `dev_docs/OPENSOURCE.md` is generated from it |

## Guidelines

- **Engine first.** Put behaviour in `scripts/lib` so the extension, CLI and MCP server stay in sync.
  Add a test in `test/engine.test.mjs`.
- **Verify versions, don't guess them.** Use `node scripts/umm.mjs versions --mc <v>`. When you change
  the template, build a scaffolded project:

  ```sh
  node scripts/umm.mjs new demo --dest /tmp && cd /tmp/demo && ./gradlew build
  ```

- **Skills** live in `skills/<name>/SKILL.md`. The frontmatter `name` must match the folder name, and
  the `description` must say when to use the skill. `npm run lint:plugin` checks this.
- **Catalog**: edit `data/catalog.json`, then run `npm run catalog:refresh`. List open-source projects
  only.
- **Docs**: generated sections sit between `<!-- AUTO:… -->` markers. Edit the `data/*.json` sources, then run
  `npm run docs:update`. Register new files in `data/docs.json`. See
  [dev_docs/DOCS_AUTOMATION.md](dev_docs/DOCS_AUTOMATION.md).
- **Backlog**: plan work in `data/backlog.json`. `TODO.md`, `MISSING.md` and `PLAN.md` follow automatically.
- **Docs**: use sentence-case headings and one H1 per file, put a language on every code block, and
  date any version-specific claim.
- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`,
  `docs:`, `chore:`). Update `CHANGELOG.md` under *Unreleased*.
- **Versions**: `package.json`, `.claude-plugin/plugin.json` and the marketplace entry must match.
  The plugin lint enforces this.

## Scope

We do not accept anti-cheat or DRM bypasses, multiplayer cheats, or anything that redistributes
Minecraft code or assets.
