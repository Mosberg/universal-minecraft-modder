// Mod Studio webview. Plain JS, no framework: renders from the extension's `state` message.
// @ts-check
(function () {
  // @ts-ignore acquireVsCodeApi is injected by VS Code
  const vscode = acquireVsCodeApi();
  const saved = vscode.getState() || {};

  const ui = {
    tab: saved.tab || "home",
    form: saved.form || {},
    touchedId: !!saved.touchedId,
    versionsMc: saved.versionsMc || "",
    versionCache: {},
    rows: [],
    rowsMc: "",
    selected: {},
    mcList: [],
    snapshots: false,
    busy: {},
    creating: false,
    created: null,
    error: "",
    applied: null,
    catalog: null,
    explore: saved.explore || { q: "", category: "", loader: "", inactive: false, recommended: false }
  };
  /** @type {any} */
  let state = null;

  const TABS = [
    ["home", "Home"],
    ["create", "Create"],
    ["versions", "Versions"],
    ["health", "Health"],
    ["explore", "Explore"],
    ["ai", "AI & Docs"]
  ];
  const DOCS = [
    ["Fabric documentation", "https://docs.fabricmc.net/"],
    ["Fabric versions (develop)", "https://fabricmc.net/develop/"],
    ["NeoForge documentation", "https://docs.neoforged.net/"],
    ["NeoForge mod generator", "https://neoforged.net/mod-generator/"],
    ["Forge documentation", "https://docs.minecraftforge.net/"],
    ["Mixin wiki", "https://github.com/SpongePowered/Mixin/wiki"],
    ["MixinExtras", "https://github.com/LlamaLad7/MixinExtras/wiki"],
    ["Minecraft Wiki (Java Edition)", "https://minecraft.wiki/w/Java_Edition"],
    ["Modrinth", "https://modrinth.com/"],
    ["CurseForge authors", "https://authors.curseforge.com/"]
  ];
  const SKILLS = [
    ["minecraft-mod-development", "Umbrella workflow, loader cheat sheet, boundaries"],
    ["multi-loader-scaffold", "New Fabric + NeoForge projects with live versions"],
    ["minecraft-toolchains", "Eras, Java, Loom/MDG/ForgeGradle, upgrades and porting"],
    ["mixins-and-access", "Mixins, MixinExtras, access wideners and transformers"],
    ["content-and-datagen", "Items, blocks, resources, data generation, GameTests"],
    ["crash-debugging", "Logs, crash reports and known failure signatures"],
    ["learn-from-open-source", "Find reference mods for a pattern; license rules"],
    ["mod-release", "Pre-flight checks and publishing"]
  ];

  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] || c);
  const send = msg => vscode.postMessage(msg);
  const persist = () => vscode.setState({ tab: ui.tab, form: ui.form, touchedId: ui.touchedId, versionsMc: ui.versionsMc, explore: ui.explore });

  // Mirrors scripts/lib/scaffold.mjs
  const slugify = name => {
    let id = String(name || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    if (id && !/^[a-z]/.test(id)) id = "mod_" + id;
    return id.slice(0, 64);
  };
  const classPrefix = name => {
    const p = String(name || "").normalize("NFKD").replace(/[^A-Za-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join("");
    return /^[A-Za-z]/.test(p) ? p : "Mod" + p;
  };
  const javaFor = mc => {
    if (!mc) return "?";
    const p = String(mc).split(/[.\-]/).map(Number);
    if (p[0] >= 2) return 25;
    const minor = p[1] || 0, patch = p[2] || 0;
    if (minor <= 16) return 8;
    if (minor === 17) return 16;
    if (minor < 20 || (minor === 20 && patch <= 4)) return 17;
    return 21;
  };

  // ------------------------------------------------------------ messages
  window.addEventListener("message", event => {
    const m = event.data;
    switch (m.type) {
      case "state": {
        const first = !state;
        state = m;
        initForm();
        if (!ui.versionsMc && state.active) ui.versionsMc = state.active.minecraftVersion || "";
        if (first) return setTab(ui.tab); // restores the persisted tab and loads its data
        break;
      }
      case "showTab":
        setTab(m.tab);
        return;
      case "versions":
        ui.versionCache[m.mc] = m.latest;
        if (m.rows && m.rows.length) {
          ui.rows = m.rows;
          ui.rowsMc = m.mc;
          ui.selected = {};
          m.rows.filter(r => r.status === "outdated").forEach(r => (ui.selected[r.component] = true));
        }
        break;
      case "minecraft":
        ui.mcList = m.list;
        if (!ui.form.mc && m.list[0]) ui.form.mc = m.list.find(v => v.stable)?.version || m.list[0].version;
        if (ui.form.mc && !ui.versionCache[ui.form.mc]) send({ type: "loadVersions", mc: ui.form.mc });
        break;
      case "busy":
        ui.busy[m.key] = m.on;
        break;
      case "folderPicked":
        ui.form.destination = m.path;
        persist();
        break;
      case "created":
        ui.creating = false;
        ui.created = m;
        break;
      case "catalog":
        ui.catalog = m;
        break;
      case "applied":
        ui.applied = m.changes;
        break;
      case "error":
        ui.error = m.message;
        ui.creating = false;
        ui.busy = {};
        break;
    }
    render();
  });

  function initForm() {
    const d = state.defaults;
    const f = ui.form;
    f.group ??= d.group;
    f.author ??= d.author;
    f.license ??= d.license;
    f.loaders ??= [...d.loaders];
    f.destination ??= d.location;
    f.includeCi ??= d.includeCi;
    f.initGit ??= d.initGit;
    f.resolve ??= true;
    if (!f.mc && d.minecraftVersion) f.mc = d.minecraftVersion;
  }

  function setTab(tab) {
    ui.tab = tab;
    ui.error = "";
    persist();
    if (tab === "create" && !ui.mcList.length) send({ type: "loadMinecraft", snapshots: ui.snapshots });
    if (tab === "explore" && !ui.catalog) send({ type: "loadCatalog" });
    if (tab === "versions") {
      const mc = ui.versionsMc || state?.active?.minecraftVersion;
      if (mc && !ui.versionCache[mc]) send({ type: "loadVersions", mc });
    }
    render();
  }

  // ------------------------------------------------------------ render
  function render() {
    const app = document.getElementById("app");
    if (!app) return;
    if (!state) return;
    const focused = /** @type {HTMLInputElement|null} */ (document.activeElement);
    const focusId = focused && focused.id;
    const selStart = focused && "selectionStart" in focused ? focused.selectionStart : null;
    const selEnd = focused && "selectionEnd" in focused ? focused.selectionEnd : null;

    const errors = state.health?.summary.errors || 0;
    const issueCount = state.health ? state.health.summary.errors + state.health.summary.warnings : 0;
    const outdated = ui.rows.filter(r => r.status === "outdated").length;
    const counts = { health: issueCount ? `<span class="count ${errors ? "error" : ""}">${issueCount}</span>` : "", versions: outdated ? `<span class="count">${outdated}</span>` : "" };

    const project = state.active;
    app.innerHTML = `
      <div class="header">
        <div class="logo" aria-hidden="true"></div>
        <div>
          <h1>Mod Studio</h1>
          <div class="sub">${project ? `${esc(project.modName || project.name)} · MC ${esc(project.minecraftVersion || "?")}` : "Universal Minecraft Modder"}</div>
        </div>
        <div class="spacer"></div>
        ${state.projects.length > 1 ? `<select id="projectSelect" title="Active project">${state.projects.map(p => `<option value="${esc(p.root)}" ${project && p.root === project.root ? "selected" : ""}>${esc(p.name)}${p.mc ? ` (${esc(p.mc)})` : ""}</option>`).join("")}</select>` : ""}
      </div>
      <nav class="tabs" role="tablist">${TABS.map(([id, label]) => `<button class="tab ${ui.tab === id ? "active" : ""}" role="tab" data-tab="${id}">${label}${counts[id] || ""}</button>`).join("")}</nav>
      <main>
        ${ui.error ? `<div class="banner error">${esc(ui.error)}</div>` : ""}
        ${({ home: renderHome, create: renderCreate, versions: renderVersions, health: renderHealth, explore: renderExplore, ai: renderAi }[ui.tab] || renderHome)()}
      </main>
      <footer>Universal Minecraft Modder v${esc(state.version)}</footer>`;

    if (focusId) {
      const el = /** @type {HTMLInputElement|null} */ (document.getElementById(focusId));
      if (el) {
        el.focus();
        if (selStart !== null && "setSelectionRange" in el) {
          try {
            el.setSelectionRange(selStart, selEnd);
          } catch {
            /* select elements */
          }
        }
      }
    }
  }

  const loaderBadge = (loader, label) => `<span class="loader ${esc(loader)}">${esc(label || loader)}</span>`;

  function renderHome() {
    const p = state.active;
    if (!p) {
      return `<div class="hero">
        <div class="block"></div>
        <h3>No Minecraft project here yet</h3>
        <p>Create a multi-loader mod in seconds, or open an existing Fabric / NeoForge / Forge project.</p>
        <div class="row" style="justify-content:center">
          <button class="btn primary" data-goto="create">Create a mod</button>
          <button class="btn" data-cmd="workbench.action.files.openFolder">Open folder…</button>
          <button class="btn ghost" data-cmd="workbench.action.openWalkthrough" data-args='["mosberg.universal-minecraft-modder#umm.gettingStarted"]'>Walkthrough</button>
        </div>
      </div>`;
    }
    const javaBad = p.requiredJava && p.javaVersion && Number(p.javaVersion) < p.requiredJava;
    const loaders = p.modules.filter(m => m.loader !== "common");
    const running = state.running.length
      ? `<section><h2>Running</h2>${state.running.map(name => `<div class="running"><div class="spinner"></div><span style="flex:1">${esc(name)}</span><button class="btn ghost" data-stop="${esc(name)}">Stop</button></div>`).join("")}</section>`
      : "";
    const action = (purpose, label, m, extra = "") =>
      m.tasks[purpose] ? `<button class="btn ${extra}" data-run="${purpose}" data-loader="${esc(m.loader)}" title="${esc((m.gradlePath ? m.gradlePath + ":" : "") + m.tasks[purpose])}">${label}</button>` : "";

    return `
      <section class="card">
        <div class="card-title">
          <strong>${esc(p.modName || p.name)}</strong>
          ${p.modId ? `<span class="code">${esc(p.modId)}</span>` : ""}
          ${p.modVersion ? `<span class="muted">v${esc(p.modVersion)}</span>` : ""}
        </div>
        <div class="chips">
          <span class="chip">Minecraft ${esc(p.minecraftVersion || "?")}</span>
          <span class="chip ${javaBad ? "bad" : ""}">Java ${esc(p.javaVersion || "?")}${p.requiredJava ? ` / needs ${esc(p.requiredJava)}` : ""}</span>
          <span class="chip ${p.hasWrapper ? "" : "bad"}">Gradle ${esc(p.gradleVersion || (p.hasWrapper ? "?" : "no wrapper"))}</span>
          ${loaders.map(m => loaderBadge(m.loader, m.label)).join(" ")}
        </div>
        <div class="small muted mono" style="margin-top:8px;word-break:break-all">${esc(p.root)}</div>
      </section>

      ${running}

      <section>
        <h2>Quick actions</h2>
        <div class="grid">
          <button class="btn primary" data-cmd="umm.build">Build</button>
          <button class="btn" data-gradle="clean">Clean</button>
          <button class="btn" data-gradle="check">Check</button>
          <button class="btn" data-cmd="umm.runTask">Run task…</button>
          <button class="btn" data-cmd="umm.refreshDependencies">Refresh deps</button>
          <button class="btn" data-cmd="umm.stopDaemons">Stop daemons</button>
        </div>
      </section>

      <section>
        <h2>Loaders</h2>
        <div class="card">
          ${loaders.length ? loaders.map(m => `
            <div class="loader-row">
              <div>${loaderBadge(m.loader, m.label)}<div class="small muted mono">${esc(m.gradlePath || "(root)")}</div></div>
              <div class="actions">
                ${action("client", "▶ Client", m, "primary")}
                ${m.tasks.client ? `<button class="btn" data-run="client" data-debug="1" data-loader="${esc(m.loader)}" title="Run with --debug-jvm and attach the Java debugger">Debug</button>` : ""}
                ${action("server", "Server", m)}
                ${action("data", "Datagen", m)}
                ${action("gametest", "GameTest", m)}
              </div>
            </div>`).join("") : `<div class="muted">No loader modules detected.</div>`}
        </div>
      </section>

      <section>
        <h2>Files &amp; diagnostics</h2>
        <div class="grid">
          <button class="btn" data-cmd="umm.openLatestLog">Latest log</button>
          <button class="btn" data-cmd="umm.openCrashReport">Crash report</button>
          <button class="btn" data-cmd="umm.openBuildOutput">Built jars</button>
          ${p.propertiesFile ? `<button class="btn" data-open="${esc(p.propertiesFile)}">gradle.properties</button>` : ""}
          ${p.modules.filter(m => m.descriptor).map(m => `<button class="btn" data-open="${esc(m.descriptor)}" title="${esc(m.descriptorRel)}">${esc(m.descriptorRel.split(/[\\/]/).pop())} (${esc(m.label)})</button>`).join("")}
        </div>
      </section>`;
  }

  function renderCreate() {
    const f = ui.form;
    const d = state.defaults;
    const id = f.modId || "";
    const idValid = /^[a-z][a-z0-9_]{1,63}$/.test(id);
    const groupValid = !f.group || /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/.test(f.group);
    const prefix = classPrefix(f.name || id || "Example Mod");
    const pkg = `${f.group || "com.example"}.${id || "modid"}`;
    const versions = f.mc ? ui.versionCache[f.mc] : null;
    const canCreate = idValid && groupValid && f.destination && f.loaders.length && !ui.creating;
    const sep = /\\/.test(f.destination || "") ? "\\" : "/";
    const mcOptions = ui.mcList.length
      ? ui.mcList.map(v => `<option value="${esc(v.version)}" ${v.version === f.mc ? "selected" : ""}>${esc(v.version)}${v.stable ? "" : " (snapshot)"}</option>`).join("")
      : f.mc ? `<option>${esc(f.mc)}</option>` : `<option value="">Loading…</option>`;

    const created = ui.created
      ? ui.created.ok
        ? `<div class="banner success"><b>Created</b> <span class="mono">${esc(ui.created.dir)}</span>${ui.created.notes?.length ? `<ul>${ui.created.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}</div>`
        : `<div class="banner error">${esc(ui.created.error)}</div>`
      : "";

    return `
      ${created}
      <div class="form">
        <label class="field"><span>Mod name</span><input type="text" id="f-name" value="${esc(f.name || "")}" placeholder="Crystal Lamps"></label>
        <div class="two">
          <label class="field"><span>Mod id</span><input type="text" id="f-modId" class="${id && !idValid ? "invalid" : ""}" value="${esc(id)}" placeholder="crystal_lamps"></label>
          <label class="field"><span>Base package</span><input type="text" id="f-group" class="${groupValid ? "" : "invalid"}" value="${esc(f.group || "")}" placeholder="com.example"></label>
        </div>
        ${id && !idValid ? `<div class="error-text">Mod id: 2-64 chars, lowercase letters, digits and _ (start with a letter). Dashes break NeoForge/Forge.</div>` : ""}
        <div class="two">
          <label class="field"><span>Author</span><input type="text" id="f-author" value="${esc(f.author || "")}"></label>
          <label class="field"><span>License</span><select id="f-license">${d.licenses.map(l => `<option ${l === f.license ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
        </div>
        <label class="field"><span>Description</span><textarea id="f-description" rows="2" placeholder="What does your mod do?">${esc(f.description || "")}</textarea></label>
        <div class="two">
          <label class="field"><span>Minecraft version</span><select id="f-mc">${mcOptions}</select></label>
          <div class="field" style="display:grid;gap:3px"><span class="hint">Loaders</span>
            <div class="row">
              ${d.loaderChoices.map(l => `<label class="check"><input type="checkbox" data-loader-check="${esc(l.id)}" ${f.loaders.includes(l.id) ? "checked" : ""}> ${loaderBadge(l.id, l.label)}</label>`).join("")}
            </div>
          </div>
        </div>
        <label class="check small"><input type="checkbox" id="f-snapshots" ${ui.snapshots ? "checked" : ""}> Show snapshots and pre-releases</label>
        <label class="field"><span>Location</span>
          <div class="row" style="flex-wrap:nowrap"><input type="text" id="f-destination" value="${esc(f.destination || "")}"><button class="btn" data-action="pickFolder">Browse…</button></div>
        </label>
        <div class="row">
          <label class="check"><input type="checkbox" id="f-includeCi" ${f.includeCi ? "checked" : ""}> GitHub Actions CI</label>
          <label class="check"><input type="checkbox" id="f-initGit" ${f.initGit ? "checked" : ""}> git init</label>
          <label class="check"><input type="checkbox" id="f-includeSpotless" ${f.includeSpotless ? "checked" : ""}> Spotless formatting</label>
          <label class="check"><input type="checkbox" id="f-includePublishing" ${f.includePublishing ? "checked" : ""}> Publishing setup</label>
          <label class="check"><input type="checkbox" id="f-includeDevConveniences" ${f.includeDevConveniences ? "checked" : ""}> Dev run conveniences</label>
          <label class="check"><input type="checkbox" id="f-includeVersionCatalog" ${f.includeVersionCatalog ? "checked" : ""}> Gradle version catalog</label>
          <label class="check"><input type="checkbox" id="f-includeStonecutter" ${f.includeStonecutter ? "checked" : ""}> Stonecutter matrix</label>
          <label class="check"><input type="checkbox" id="f-resolve" ${f.resolve ? "checked" : ""}> Latest versions</label>
        </div>

        <div class="preview">
          <div><span>Folder</span><span class="mono">${esc((f.destination || "…") + sep + (id || "modid"))}</span></div>
          <div><span>Package</span><span class="mono">${esc(pkg)}</span></div>
          <div><span>Entry points</span><span class="mono">${f.loaders.map(l => esc(prefix + (l === "neoforge" ? "NeoForge" : "Fabric"))).join(", ") || "-"}</span></div>
          <div><span>Java</span><span>${esc(javaFor(f.mc))}</span></div>
          ${f.resolve && versions ? `
            ${f.loaders.includes("fabric") ? `<div><span>Fabric</span><span class="mono">Loom ${esc(versions.loom || "?")} · Loader ${esc(versions.fabricLoader || "?")} · API ${esc(versions.fabricApi || "n/a")}</span></div>` : ""}
            ${f.loaders.includes("neoforge") ? `<div><span>NeoForge</span><span class="mono">${esc(versions.neoforge || "n/a")} · MDG ${esc(versions.moddev || "?")}</span></div>` : ""}
            <div><span>Gradle</span><span class="mono">${esc(versions.gradle || "?")}</span></div>` : f.resolve && f.mc ? `<div><span>Versions</span><span class="muted">resolving…</span></div>` : ""}
        </div>
        ${f.resolve && versions && f.loaders.includes("neoforge") && !versions.neoforge ? `<div class="error-text">No NeoForge build exists for ${esc(f.mc)} yet.</div>` : ""}
        ${f.resolve && versions && f.loaders.includes("fabric") && !versions.fabricApi ? `<div class="error-text">No Fabric API build exists for ${esc(f.mc)} yet.</div>` : ""}

        <button class="btn primary wide" data-action="create" ${canCreate ? "" : "disabled"}>${ui.creating ? "Creating…" : "Create mod"}</button>
        <div class="hint">Template: common module + ServiceLoader platform bridge, Fabric (Loom) and NeoForge (ModDevGradle), Gradle wrapper, foojay toolchains. Forge-only projects: use the official MDK.</div>
      </div>`;
  }

  function renderVersions() {
    const p = state.active;
    const mc = ui.versionsMc || p?.minecraftVersion || "";
    const latest = mc ? ui.versionCache[mc] : null;
    const projectMode = p && mc === p.minecraftVersion && ui.rowsMc === mc && ui.rows.length;
    const busy = ui.busy.versions;
    const labels = { gradle: "Gradle", loom: "Fabric Loom", fabricLoader: "Fabric Loader", fabricApi: "Fabric API", moddev: "NeoForge ModDevGradle", neoforge: "NeoForge", forge: "Forge", forgeGradle: "ForgeGradle", java: "Java" };

    let body = "";
    if (!mc) body = `<div class="muted">Enter a Minecraft version to look up toolchain versions.</div>`;
    else if (!latest) body = `<div class="muted">${busy ? "Resolving…" : "No data yet."}</div>`;
    else if (projectMode) {
      const anySelected = Object.values(ui.selected).some(Boolean);
      body = `
        <table>
          <thead><tr><th></th><th>Component</th><th>Current</th><th>Latest</th><th></th></tr></thead>
          <tbody>${ui.rows.map(r => `
            <tr>
              <td>${r.status === "outdated" ? `<input type="checkbox" data-select="${esc(r.component)}" ${ui.selected[r.component] ? "checked" : ""}>` : ""}</td>
              <td>${esc(r.label)}<div class="small muted mono">${esc(r.key || "")}</div></td>
              <td class="version">${esc(r.current || "-")}</td>
              <td class="version">${esc(r.latest || "-")}</td>
              <td><span class="status ${esc(r.status)}">${esc(r.status)}</span></td>
            </tr>`).join("")}</tbody>
        </table>
        <div class="row" style="margin-top:10px">
          <button class="btn primary" data-action="applyUpdates" ${anySelected ? "" : "disabled"}>Apply selected</button>
          <span class="hint">Writes gradle.properties / gradle-wrapper.properties, then offers a dependency refresh.</span>
        </div>
        ${ui.applied ? `<div class="banner success" style="margin-top:10px">${ui.applied.length ? ui.applied.map(esc).join("<br>") : "Nothing changed."}</div>` : ""}`;
    } else {
      body = `<table><thead><tr><th>Component</th><th>Latest for ${esc(mc)}</th></tr></thead><tbody>
        ${Object.keys(labels).map(k => `<tr><td>${labels[k]}</td><td class="version">${esc(latest[k] || "-")}${!latest[k] && latest.errors?.[k] ? `<div class="small muted">${esc(latest.errors[k])}</div>` : ""}</td></tr>`).join("")}
      </tbody></table>`;
    }
    return `
      <section>
        <div class="row" style="flex-wrap:nowrap">
          <input type="text" id="v-mc" value="${esc(mc)}" placeholder="26.3 or 1.21.1" style="max-width:160px">
          <button class="btn" data-action="lookup">${busy ? "…" : "Look up"}</button>
          <button class="btn ghost" data-action="refreshVersions" title="Bypass cache">Refresh</button>
        </div>
        ${latest?.resolvedAt ? `<div class="hint" style="margin-top:4px">Resolved ${esc(new Date(latest.resolvedAt).toLocaleString())} from Fabric meta, Modrinth, NeoForged and Forge mavens, services.gradle.org</div>` : ""}
      </section>
      <section class="card">${body}</section>`;
  }

  function renderHealth() {
    const p = state.active;
    if (!p) return `<div class="muted">Open or create a project to see its health.</div>`;
    const h = state.health;
    if (!h) return `<button class="btn primary" data-action="validate">Validate project</button>`;
    const { errors, warnings, infos } = h.summary;
    return `
      <div class="summary">
        <div class="big ${errors ? "error" : "ok"}"><b>${errors}</b>errors</div>
        <div class="big ${warnings ? "warning" : "ok"}"><b>${warnings}</b>warnings</div>
        <div class="big"><b>${infos}</b>tips</div>
      </div>
      <div class="row between" style="margin:10px 0">
        <span class="hint">Static checks: descriptors, entrypoints, mixins, ids, Java/Gradle, 26.x Loom rules, secrets.</span>
        <span class="row">
          <button class="btn" data-action="validate">Re-validate</button>
          <button class="btn ghost" data-action="publishCheck">Publish check</button>
        </span>
      </div>
      <section class="card">
        ${h.issues.length ? h.issues.map(i => `
          <div class="issue">
            <div class="sev ${esc(i.severity)}" title="${esc(i.severity)}">${i.severity === "error" ? "✕" : i.severity === "warning" ? "!" : "i"}</div>
            <div>
              <div>${esc(i.message)}</div>
              <div class="small muted"><code>${esc(i.code)}</code>${i.file ? ` · <button class="link" data-open="${esc(i.file)}" data-line="${esc(i.line || 1)}">${esc(i.rel || i.file)}${i.line ? ":" + esc(i.line) : ""}</button>` : ""}</div>
              ${i.fix ? `<div class="small">Fix: ${esc(i.fix)}</div>` : ""}
            </div>
          </div>`).join("") : `<div class="hero" style="padding:12px"><h3>All clear</h3><p>No problems found.</p></div>`}
      </section>`;
  }

  const STATUS_CLASS = { active: "ok", maintenance: "unknown", stale: "outdated", superseded: "missing", archived: "missing", link: "unknown" };
  const fmtStars = n => (n === undefined || n === null ? "" : n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(n));

  function renderExplore() {
    const c = ui.catalog;
    if (!c) return `<div class="muted">Loading catalog…</div>`;
    const x = ui.explore;
    const terms = x.q.toLowerCase().split(/s+/).filter(Boolean);
    const list = c.entries
      .filter(e => x.inactive || (e.status !== "archived" && e.status !== "superseded"))
      .filter(e => !x.category || e.category === x.category)
      .filter(e => !x.loader || !e.loaders.length || e.loaders.includes(x.loader))
      .filter(e => !x.recommended || e.recommended)
      .filter(e => {
        const hay = [e.name, e.summary, e.note, e.category, ...e.studyFor, ...e.loaders].join(" ").toLowerCase();
        return terms.every(t => hay.includes(t));
      })
      .sort((a, b) => Number(b.recommended) - Number(a.recommended) || (b.stars || 0) - (a.stars || 0));
    const catTitle = Object.fromEntries(c.categories.map(k => [k.id, k.emoji + " " + k.title]));
    return `
      <section class="form">
        <input type="text" id="x-q" value="${esc(x.q)}" placeholder="Search: multiblock, networking, worldgen, mixins…">
        <div class="two">
          <select id="x-category"><option value="">All categories</option>${c.categories.map(k => `<option value="${esc(k.id)}" ${x.category === k.id ? "selected" : ""}>${esc(k.emoji + " " + k.title)}</option>`).join("")}</select>
          <select id="x-loader"><option value="">Any loader</option>${["fabric", "neoforge", "forge", "quilt"].map(l => `<option value="${l}" ${x.loader === l ? "selected" : ""}>${l}</option>`).join("")}</select>
        </div>
        <div class="row">
          <label class="check small"><input type="checkbox" id="x-recommended" ${x.recommended ? "checked" : ""}> ⭐ Recommended only</label>
          <label class="check small"><input type="checkbox" id="x-inactive" ${x.inactive ? "checked" : ""}> Show archived/superseded</label>
        </div>
        <div class="hint">${list.length} of ${c.entries.length} · verified ${esc((c.refreshedAt || "").slice(0, 10))} · check each license before reusing code</div>
      </section>
      <section>
        ${list.map(e => `
          <div class="card">
            <div class="row between">
              <button class="link" data-url="${esc(e.link)}"><b>${esc(e.name)}</b></button>
              <span class="status ${STATUS_CLASS[e.status] || "unknown"}">${esc(e.status)}</span>
            </div>
            <div class="small" style="margin-top:4px">${esc(e.summary)}</div>
            ${e.note || e.supersededBy ? `<div class="small muted" style="margin-top:4px">${esc([e.note, e.supersededBy ? "Superseded by " + e.supersededBy + "." : ""].filter(Boolean).join(" "))}</div>` : ""}
            <div class="chips">
              ${e.recommended ? `<span class="chip good">⭐ recommended</span>` : ""}
              ${e.loaders.map(l => loaderBadge(l, l)).join(" ")}
              ${e.license ? `<span class="chip">${esc(e.license)}</span>` : ""}
              ${e.stars !== undefined && e.stars !== null ? `<span class="chip">★ ${fmtStars(e.stars)}</span>` : ""}
              ${e.host === "gitlab" ? `<span class="chip">GitLab</span>` : ""}
              <span class="chip">${esc(catTitle[e.category] || e.category)}</span>
            </div>
            ${e.studyFor.length ? `<div class="small muted" style="margin-top:6px">Study for: ${e.studyFor.map(esc).join(" · ")}</div>` : ""}
          </div>`).join("") || `<div class="muted">No matches.</div>`}
      </section>`;
  }

  function renderAi() {
    const a = state.agents;
    const claude = `/plugin marketplace add ${a.marketplace}\n/plugin install ${a.plugin}`;
    const copilot = `copilot plugin marketplace add ${a.marketplace}\ncopilot plugin install ${a.plugin}`;
    const mcp = JSON.stringify({ mcpServers: { "minecraft-modder": { command: "node", args: [a.mcpScript] } } }, null, 2);
    return `
      <section>
        <h2>Agent plugin</h2>
        <div class="card stack">
          <div>Skills, agents, slash commands and the MCP server for Claude Code and GitHub Copilot. Marketplace: <span class="code">${esc(a.marketplace)}</span></div>
          <div><div class="row between"><b>Claude Code</b><button class="btn ghost" data-copy="${esc(claude)}">Copy</button></div><pre class="snippet">${esc(claude)}</pre></div>
          <div><div class="row between"><b>GitHub Copilot CLI</b><button class="btn ghost" data-copy="${esc(copilot)}">Copy</button></div><pre class="snippet">${esc(copilot)}</pre></div>
        </div>
      </section>
      <section>
        <h2>MCP server</h2>
        <div class="card stack">
          <div class="row between">
            <span>${a.mcpEnabled ? `<span class="chip good">Registered for Copilot in VS Code</span>` : `<span class="chip">Disabled (umm.mcp.enabled)</span>`}</span>
            <button class="btn ghost" data-copy="${esc(mcp)}">Copy config</button>
          </div>
          <div class="small muted">Tools: umm_project_info, umm_validate, umm_publish_check, umm_versions, umm_minecraft_versions, umm_outdated, umm_update_versions, umm_new_project, umm_logs, umm_references</div>
        </div>
      </section>
      <section>
        <h2>Skills</h2>
        <div class="card"><ul class="links">${SKILLS.map(([n, d]) => `<li><span class="code">${esc(n)}</span> <span class="small muted">${esc(d)}</span></li>`).join("")}</ul></div>
      </section>
      <section>
        <h2>Guides</h2>
        <div class="card">
          <ul class="links">
            <li><button class="link" data-cmd="umm.openWorkflow">AI-assisted mod workflow</button></li>
            <li><button class="link" data-cmd="workbench.action.openWalkthrough" data-args='["mosberg.universal-minecraft-modder#umm.gettingStarted"]'>Getting started walkthrough</button></li>
            ${state.knowledge.map(k => `<li><button class="link" data-knowledge="${esc(k.file)}">${esc(k.title)}</button></li>`).join("")}
          </ul>
        </div>
      </section>
      <section>
        <h2>Documentation</h2>
        <div class="card"><ul class="links">${DOCS.map(([t, u]) => `<li><button class="link" data-url="${esc(u)}">${esc(t)}</button></li>`).join("")}</ul></div>
      </section>`;
  }

  // ------------------------------------------------------------ events
  document.addEventListener("click", event => {
    const target = /** @type {HTMLElement} */ (event.target);
    const el = /** @type {HTMLElement|null} */ (target.closest("[data-tab],[data-goto],[data-cmd],[data-gradle],[data-run],[data-stop],[data-open],[data-action],[data-copy],[data-url],[data-knowledge]"));
    if (!el) return;
    const ds = el.dataset;
    if (ds.tab) return setTab(ds.tab);
    if (ds.goto) return setTab(ds.goto);
    if (ds.cmd) return send({ type: "command", id: ds.cmd, args: ds.args ? JSON.parse(ds.args) : [] });
    if (ds.gradle) return send({ type: "gradle", tasks: ds.gradle.split(" ") });
    if (ds.run) return send({ type: "run", purpose: ds.run, loader: ds.loader, debug: !!ds.debug });
    if (ds.stop) return send({ type: "stopTask", name: ds.stop });
    if (ds.open) return send({ type: "openFile", file: ds.open, line: Number(ds.line || 1) });
    if (ds.copy) return send({ type: "copy", text: ds.copy });
    if (ds.url) return send({ type: "openExternal", url: ds.url });
    if (ds.knowledge) return send({ type: "openKnowledge", file: ds.knowledge });
    switch (ds.action) {
      case "pickFolder":
        return send({ type: "pickFolder" });
      case "validate":
        return send({ type: "validate" });
      case "publishCheck":
        return send({ type: "publishCheck" });
      case "lookup":
      case "refreshVersions": {
        const input = /** @type {HTMLInputElement|null} */ (document.getElementById("v-mc"));
        ui.versionsMc = (input?.value || "").trim();
        ui.applied = null;
        persist();
        if (ui.versionsMc) send({ type: "loadVersions", mc: ui.versionsMc, force: ds.action === "refreshVersions" });
        return render();
      }
      case "applyUpdates":
        return send({ type: "applyUpdates", components: Object.keys(ui.selected).filter(k => ui.selected[k]) });
      case "create": {
        const f = ui.form;
        ui.creating = true;
        ui.created = null;
        render();
        return send({
          type: "create",
          options: {
            modId: f.modId,
            modName: f.name || f.modId,
            group: f.group,
            author: f.author,
            description: f.description,
            license: f.license,
            loaders: f.loaders,
            minecraftVersion: f.mc,
            destination: f.destination,
            includeCi: f.includeCi,
            includeSpotless: f.includeSpotless,
            includePublishing: f.includePublishing,
            includeDevConveniences: f.includeDevConveniences,
            includeVersionCatalog: f.includeVersionCatalog,
            includeStonecutter: f.includeStonecutter,
            initGit: f.initGit,
            resolveVersions: f.resolve
          }
        });
      }
    }
  });

  document.addEventListener("input", event => {
    const el = /** @type {HTMLInputElement} */ (event.target);
    if (el.id === "x-q") {
      ui.explore.q = el.value;
      persist();
      return render();
    }
    if (!el.id?.startsWith("f-") || el.type === "checkbox" || el.tagName === "SELECT") return;
    const key = el.id.slice(2);
    ui.form[key] = el.value;
    if (key === "modId") ui.touchedId = !!el.value;
    if (key === "name" && !ui.touchedId) ui.form.modId = slugify(el.value);
    persist();
    render();
  });

  document.addEventListener("change", event => {
    const el = /** @type {HTMLInputElement} */ (event.target);
    if (el.id === "projectSelect") return send({ type: "selectProject", root: el.value });
    if (el.id?.startsWith("x-") && el.id !== "x-q") {
      const key = el.id.slice(2);
      ui.explore[key] = el.type === "checkbox" ? el.checked : el.value;
      persist();
      return render();
    }
    if (el.dataset.select) {
      ui.selected[el.dataset.select] = el.checked;
      return render();
    }
    if (el.dataset.loaderCheck) {
      const id = el.dataset.loaderCheck;
      ui.form.loaders = el.checked ? [...new Set([...ui.form.loaders, id])] : ui.form.loaders.filter(l => l !== id);
      persist();
      return render();
    }
    if (el.id === "f-snapshots") {
      ui.snapshots = el.checked;
      return send({ type: "loadMinecraft", snapshots: ui.snapshots });
    }
    if (el.id === "f-mc") {
      ui.form.mc = el.value;
      persist();
      if (ui.form.resolve && el.value && !ui.versionCache[el.value]) send({ type: "loadVersions", mc: el.value });
      return render();
    }
    if (el.id === "f-license") {
      ui.form.license = el.value;
      persist();
      return;
    }
    if (el.id?.startsWith("f-") && el.type === "checkbox") {
      ui.form[el.id.slice(2)] = el.checked;
      persist();
      if (el.id === "f-resolve" && el.checked && ui.form.mc && !ui.versionCache[ui.form.mc]) send({ type: "loadVersions", mc: ui.form.mc });
      return render();
    }
  });

  document.addEventListener("keydown", event => {
    const el = /** @type {HTMLElement} */ (event.target);
    if (event.key === "Enter" && el.id === "v-mc") {
      event.preventDefault();
      /** @type {HTMLElement|null} */ (document.querySelector('[data-action="lookup"]'))?.click();
    }
  });

  send({ type: "ready" });
})();
