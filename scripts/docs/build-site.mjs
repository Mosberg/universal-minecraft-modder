#!/usr/bin/env node
// Assemble the documentation site (MkDocs Material) and the GitHub wiki from data/docs.json.
//   node scripts/docs/build-site.mjs           -> .site/docs + .site/mkdocs.yml  (then: mkdocs build -f .site/mkdocs.yml)
//   node scripts/docs/build-site.mjs --wiki    -> .site/wiki (flattened pages, _Sidebar.md, _Footer.md)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { entryStatus, entryUrl, loadCatalog } from "../lib/catalog.mjs";
import { abs, frontmatter, listFiles, readJson, readText } from "./lib.mjs";

const OUT = ".site";

function pages() {
  const docs = readJson("data/docs.json");
  const sections = docs.sections.map(s => ({ title: s.title, pages: [...s.pages] }));
  const skills = listFiles("skills", p => p.endsWith("/SKILL.md")).map(p => {
    const fm = frontmatter(readText(p));
    return { path: p, title: fm.name ?? path.posix.basename(path.posix.dirname(p)), wiki: `${docs.generatedSections.skills.wikiPrefix}${fm.name}`, description: fm.description };
  });
  sections.splice(sections.length - 1, 0, { title: docs.generatedSections.skills.title, pages: skills });
  return { docs, sections, all: sections.flatMap(s => s.pages) };
}

// README -> home page; MkDocs excludes /templates/ by default, so template docs move to template-docs/.
const sitePath = p => (p === "README.md" ? "index.md" : p.replace(/^templates\//, "template-docs/"));
const blobUrl = (docs, p) => `https://github.com/${docs.site.repo}/blob/${docs.site.branch}/${p}`;
const treeUrl = (docs, p) => `https://github.com/${docs.site.repo}/tree/${docs.site.branch}/${p}`;

/** Rewrite relative links in `text` (a page at repo path `from`) using `resolve(targetRepoPath, anchor) -> url|undefined`. */
function rewriteLinks(text, from, resolve) {
  return text.replace(/(!?)\[([^\]]*)\]\(([^)\s]+)(\s+"[^"]*")?\)/g, (all, bang, label, href, title = "") => {
    if (/^(https?:|mailto:|#|data:)/.test(href)) return all;
    const [p, anchor] = href.split("#");
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(from), decodeURI(p)));
    const url = resolve(target, anchor ? `#${anchor}` : "", !!bang);
    return url ? `${bang}[${label}](${url}${title})` : all;
  });
}

const stripAutoComments = text => text.replace(/^<!-- \/?AUTO:[^\n]*-->\n/gm, "");

export function buildSite() {
  const { docs, sections, all } = pages();
  const known = new Map(all.map(p => [p.path, p]));
  fs.rmSync(abs(`${OUT}/docs`), { recursive: true, force: true });
  for (const page of all) {
    const dest = abs(`${OUT}/docs/${sitePath(page.path)}`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const text = rewriteLinks(stripAutoComments(readText(page.path)), page.path, (target, anchor, image) => {
      if (known.has(target)) return encodeURI(path.posix.relative(path.posix.dirname(sitePath(page.path)), sitePath(target))) + anchor;
      if (image && fs.existsSync(abs(target))) {
        const assetDest = abs(`${OUT}/docs/${target}`);
        fs.mkdirSync(path.dirname(assetDest), { recursive: true });
        fs.copyFileSync(abs(target), assetDest);
        return encodeURI(path.posix.relative(path.posix.dirname(sitePath(page.path)), target));
      }
      if (fs.existsSync(abs(target))) return (fs.statSync(abs(target)).isDirectory() ? treeUrl(docs, target) : blobUrl(docs, target)) + anchor;
      return undefined;
    });
    fs.writeFileSync(dest, text);
  }
  // Site-only pages and assets (docs-site/) + the directory data generated from the catalog.
  for (const f of listFiles("docs-site")) {
    const dest = abs(`${OUT}/docs/${f.slice("docs-site/".length)}`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(abs(f), dest);
  }
  const catalog = loadCatalog();
  fs.writeFileSync(abs(`${OUT}/docs/mods.json`), JSON.stringify({
    refreshedAt: (catalog.refreshedAt ?? "").slice(0, 10),
    categories: catalog.categories,
    entries: catalog.entries.map(e => ({
      id: e.id, name: e.name, category: e.category, summary: e.summary, loaders: e.loaders ?? [], studyFor: e.studyFor ?? [],
      recommended: !!e.recommended, note: e.note, supersededBy: e.supersededBy, status: entryStatus(e), link: entryUrl(e),
      host: e.repo?.split(":")[0], license: e.meta?.license, stars: e.meta?.stars, lastPush: e.meta?.lastPush?.slice(0, 10)
    }))
  }));
  const nav = sections.map(s => ({ [s.title]: s.pages.map(p => ({ [p.title]: sitePath(p.path) })) }));
  nav[1]["Developer Docs"].splice(5, 0, { "Mod Directory (interactive)": "directory.md" });
  const yaml = [
    `site_name: ${docs.site.name}`,
    `site_description: ${JSON.stringify(docs.site.description)}`,
    `site_url: ${docs.site.url}`,
    `repo_url: https://github.com/${docs.site.repo}`,
    `repo_name: ${docs.site.repo}`,
    `edit_uri: edit/${docs.site.branch}/`,
    "docs_dir: docs",
    "site_dir: build",
    "theme:",
    "  name: material",
    "  logo: assets/icon.png",
    "  favicon: assets/icon.png",
    "  features: [navigation.tabs, navigation.sections, navigation.top, navigation.indexes, navigation.footer, search.suggest, search.highlight, content.code.copy, content.action.edit, toc.follow]",
    "  palette:",
    "    - media: '(prefers-color-scheme: light)'",
    "      scheme: default",
    "      primary: green",
    "      accent: light green",
    "      toggle: { icon: material/weather-night, name: Switch to dark mode }",
    "    - media: '(prefers-color-scheme: dark)'",
    "      scheme: slate",
    "      primary: green",
    "      accent: light green",
    "      toggle: { icon: material/weather-sunny, name: Switch to light mode }",
    "  icon: { repo: fontawesome/brands/github }",
    "markdown_extensions:",
    "  - admonition",
    "  - attr_list",
    "  - md_in_html",
    "  - tables",
    "  - toc:",
    "      permalink: true",
    "      slugify: !!python/object/apply:pymdownx.slugs.slugify { kwds: { case: lower } }",
    "  - github-callouts",
    "  - pymdownx.details",
    "  - pymdownx.tasklist: { custom_checkbox: true }",
    "  - pymdownx.highlight: { anchor_linenums: true }",
    "  - pymdownx.inlinehilite",
    "  - pymdownx.emoji:",
    "      emoji_index: !!python/name:material.extensions.emoji.twemoji",
    "      emoji_generator: !!python/name:material.extensions.emoji.to_svg",
    "  - pymdownx.superfences:",
    "      custom_fences:",
    "        - name: mermaid",
    "          class: mermaid",
    "          format: !!python/name:pymdownx.superfences.fence_code_format",
    "plugins: [search]",
    "extra_css: [assets/css/directory.css]",
    "extra_javascript: [assets/js/directory.js]",
    "extra:",
    "  generator: false",
    `  social: [{ icon: fontawesome/brands/github, link: "https://github.com/${docs.site.repo}" }]`,
    "nav:",
    ...JSON.stringify(nav, null, 2).split("\n").length ? toYamlNav(nav) : []
  ].join("\n");
  fs.mkdirSync(abs(`${OUT}/docs/assets`), { recursive: true });
  fs.copyFileSync(abs("media/icon.png"), abs(`${OUT}/docs/assets/icon.png`));
  fs.writeFileSync(abs(`${OUT}/mkdocs.yml`), yaml + "\n");
  return { pages: all.length };
}

function toYamlNav(nav) {
  const lines = [];
  for (const section of nav) {
    const [title, items] = Object.entries(section)[0];
    lines.push(`  - ${JSON.stringify(title)}:`);
    for (const item of items) {
      const [t, p] = Object.entries(item)[0];
      lines.push(`      - ${JSON.stringify(t)}: ${JSON.stringify(p)}`);
    }
  }
  return lines;
}

export function buildWiki() {
  const { docs, sections, all } = pages();
  const byPath = new Map(all.map(p => [p.path, p]));
  const dir = abs(`${OUT}/wiki`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const raw = p => `https://raw.githubusercontent.com/${docs.site.repo}/${docs.site.branch}/${p}`;
  for (const page of all) {
    let text = rewriteLinks(stripAutoComments(readText(page.path)), page.path, (target, anchor, image) => {
      if (byPath.has(target)) return byPath.get(target).wiki + anchor;
      if (!fs.existsSync(abs(target))) return undefined;
      if (image) return raw(target);
      return (fs.statSync(abs(target)).isDirectory() ? treeUrl(docs, target) : blobUrl(docs, target)) + anchor;
    });
    text = `> 📄 Source: [\`${page.path}\`](${blobUrl(docs, page.path)}) · generated from the repository; edit there, not here.\n\n${text}`;
    fs.writeFileSync(path.join(dir, `${page.wiki}.md`), text);
  }
  const sidebar = [`### [${docs.site.name}](Home)`, "", `🌐 [Docs site](${docs.site.url})`, ""];
  for (const s of sections) {
    sidebar.push(`**${s.title}**`, "", ...s.pages.map(p => `- [${p.title}](${p.wiki})`), "");
  }
  fs.writeFileSync(path.join(dir, "_Sidebar.md"), sidebar.join("\n"));
  fs.writeFileSync(path.join(dir, "_Footer.md"), `Generated from [${docs.site.repo}](https://github.com/${docs.site.repo}) by \`npm run docs:wiki\`. Edit the repository, not the wiki.\n`);
  return { pages: all.length };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  if (process.argv.includes("--wiki")) console.log(`wiki: ${buildWiki().pages} pages -> ${OUT}/wiki`);
  else console.log(`site: ${buildSite().pages} pages -> ${OUT}/docs (mkdocs build -f ${OUT}/mkdocs.yml)`);
}
