// Interactive mod directory for the docs site. Reads mods.json (generated from data/catalog.json).
(function () {
  "use strict";
  // Site root = where assets/js/directory.js lives (works for any page depth and any Pages base path).
  const SCRIPT = document.currentScript && document.currentScript.src;
  const siteRoot = () => (SCRIPT ? SCRIPT.replace(/assets\/js\/directory\.js.*$/, "") : "/");
  const STATUS = {
    active: ["🟢", "active"], maintenance: ["🟡", "maintenance"], stale: ["🟠", "stale"],
    superseded: ["⚪", "superseded"], archived: ["⚫", "archived"], link: ["🔗", "link"]
  };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const stars = n => (n == null ? "" : n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(n));

  function init(root) {
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "1";
    fetch(siteRoot() + (root.dataset.src || "mods.json"))
      .then(r => r.json())
      .then(data => render(root, data))
      .catch(() => (root.innerHTML = '<p class="umm-dir-empty">Could not load mods.json.</p>'));
  }

  function render(root, data) {
    const params = new URLSearchParams(location.hash.slice(1));
    const state = {
      q: params.get("q") || "",
      category: params.get("category") || "",
      loader: params.get("loader") || "",
      inactive: params.get("inactive") === "1",
      recommended: params.get("recommended") === "1"
    };
    root.innerHTML = `
      <div class="umm-dir-controls">
        <input type="search" class="umm-dir-q" placeholder="Search: multiblock, worldgen, networking, shaders…" value="${esc(state.q)}" aria-label="Search">
        <select class="umm-dir-cat" aria-label="Category"><option value="">All categories</option>${data.categories.map(c => `<option value="${esc(c.id)}">${esc(c.emoji + " " + c.title)}</option>`).join("")}</select>
        <select class="umm-dir-loader" aria-label="Loader"><option value="">Any loader</option>${["fabric", "neoforge", "forge", "quilt"].map(l => `<option value="${l}">${l}</option>`).join("")}</select>
        <label><input type="checkbox" class="umm-dir-rec"> ⭐ Recommended</label>
        <label><input type="checkbox" class="umm-dir-inactive"> Show archived / superseded</label>
      </div>
      <p class="umm-dir-count"></p>
      <div class="umm-dir-grid"></div>`;
    const $ = sel => root.querySelector(sel);
    $(".umm-dir-cat").value = state.category;
    $(".umm-dir-loader").value = state.loader;
    $(".umm-dir-rec").checked = state.recommended;
    $(".umm-dir-inactive").checked = state.inactive;
    const cats = Object.fromEntries(data.categories.map(c => [c.id, c]));

    function update() {
      state.q = $(".umm-dir-q").value;
      state.category = $(".umm-dir-cat").value;
      state.loader = $(".umm-dir-loader").value;
      state.recommended = $(".umm-dir-rec").checked;
      state.inactive = $(".umm-dir-inactive").checked;
      const hash = new URLSearchParams(Object.entries(state).filter(([, v]) => v && v !== "0").map(([k, v]) => [k, v === true ? "1" : v]));
      history.replaceState(null, "", hash.toString() ? "#" + hash : location.pathname);
      const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      const list = data.entries
        .filter(e => state.inactive || (e.status !== "archived" && e.status !== "superseded"))
        .filter(e => !state.category || e.category === state.category)
        .filter(e => !state.loader || !e.loaders.length || e.loaders.includes(state.loader))
        .filter(e => !state.recommended || e.recommended)
        .filter(e => {
          const hay = [e.name, e.summary, e.note, e.category, ...(e.studyFor || []), ...e.loaders].join(" ").toLowerCase();
          return terms.every(t => hay.includes(t));
        })
        .sort((a, b) => Number(b.recommended) - Number(a.recommended) || (b.stars || 0) - (a.stars || 0));
      $(".umm-dir-count").textContent = `${list.length} of ${data.entries.length} projects · verified ${data.refreshedAt}`;
      $(".umm-dir-grid").innerHTML = list.map(e => {
        const [icon, label] = STATUS[e.status] || ["", e.status];
        return `<article class="umm-dir-card">
          <header><a href="${esc(e.link)}" target="_blank" rel="noopener">${esc(e.name)}</a>${e.recommended ? ' <span title="recommended">⭐</span>' : ""}</header>
          <p>${esc(e.summary)}</p>
          ${e.note || e.supersededBy ? `<p class="umm-dir-note">${esc([e.note, e.supersededBy ? "Superseded by " + e.supersededBy + "." : ""].filter(Boolean).join(" "))}</p>` : ""}
          <div class="umm-dir-tags">
            <span class="umm-dir-tag">${icon} ${esc(label)}</span>
            ${e.loaders.map(l => `<span class="umm-dir-tag umm-dir-${esc(l)}">${esc(l)}</span>`).join("")}
            ${e.license ? `<span class="umm-dir-tag">${esc(e.license)}</span>` : ""}
            ${e.stars != null ? `<span class="umm-dir-tag">★ ${stars(e.stars)}</span>` : ""}
            ${e.host === "gitlab" ? '<span class="umm-dir-tag">GitLab</span>' : ""}
            <span class="umm-dir-tag">${esc((cats[e.category] || {}).emoji || "")} ${esc((cats[e.category] || {}).title || e.category)}</span>
          </div>
          ${e.studyFor && e.studyFor.length ? `<p class="umm-dir-study">Study for: ${e.studyFor.map(esc).join(" · ")}</p>` : ""}
        </article>`;
      }).join("") || '<p class="umm-dir-empty">No matches.</p>';
    }
    root.addEventListener("input", update);
    root.addEventListener("change", update);
    update();
  }

  const boot = () => init(document.getElementById("umm-directory"));
  if (window.document$ && typeof window.document$.subscribe === "function") window.document$.subscribe(boot); // Material instant navigation
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
