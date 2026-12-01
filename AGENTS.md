# Agent Guide

Instructions for AI coding agents working **on this repository**. To use the toolkit on a mod, see
`skills/`.

## Commands

```sh
npm ci
npm test                                   # typecheck, plugin lint, catalog doc check, unit tests, bundle
node scripts/umm.mjs validate templates/multi-loader
node scripts/umm.mjs new demo --dest <tmp> # then ./gradlew build in <tmp>/demo (needs JDK 25)
```

## Rules

- Put behaviour in `scripts/lib/` (plain ESM, no dependencies). The extension (`src/`), the CLI and
  the MCP server only wrap it. Add tests to `test/engine.test.mjs`.
- The template in `templates/multi-loader` must keep building. Verify version changes with
  `umm versions` and a real Gradle build, and never guess version numbers.
- `dev_docs/OPENSOURCE.md`, `TODO.md`, `MISSING.md` and every `<!-- AUTO:… -->` block are generated. Edit `data/*.json`
  (catalog, backlog, versions, docs registry), then run `npm run docs:update`. `npm run docs:check` must pass.
- Keep the versions in `package.json`, `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`
  identical, and record changes in `CHANGELOG.md`.
- Skills: `skills/<name>/SKILL.md`, with a frontmatter `name` equal to the folder name.
- Out of scope: anti-cheat or DRM bypasses, multiplayer cheats, redistributing Minecraft code or assets,
  and committing secrets.

<!-- dukehoff-mcp:start -->

## Java code

These hints apply when the Java MCP tools (server `java`) are connected; without them, ignore this section.
To rename, move or delete Java code or change a method's signature, use the Java MCP tools
(`rename`, `move`, `change_signature`, `safe_delete`) instead of editing files: one call updates
every reference, also in other modules, and checks that everything still compiles.
To find who calls or uses a method, field or class, use `find_usages` (`group_by: "caller"` names the
calling methods).
For the same kind of change at many places (migrations, modernizations, replacing an API), use
`apply_rule`: structural rewrite rules that check types and match whole statements, not text.
For JUnit 4 to 5, javax to jakarta or a Java modernization, start with `apply_rule` and
`pack: "junit5"`, `"jakarta"` or `"modernize"` (a dry run first), then finish what the result lists by hand.
Before calling a method of the JDK or a dependency whose exact signature you are unsure of, look it
up with `outline`.

<!-- dukehoff-mcp:end -->
