/* Life-sciences ecosystem map for the public page.
   Needs d3@7 and topojson-client@3 loaded first (see public.html).
   Data: data/israel-biotech.json (companies) and data/israel-region.topo.json (borders), loaded with fetch.
   Everything is wrapped in this function, so nothing leaks into the rest of the page. */
(function () {
"use strict";
const root = document.getElementById("nbm");
if (!root) return;
if (!window.d3 || !window.topojson) { root.innerHTML = '<p class="nbm-empty">The map could not load. Please refresh the page.</p>'; return; }
const d3 = window.d3, topojson = window.topojson;
const BASE = root.dataset.base ?? "data/";
const HTAG = root.dataset.heading === "1" ? "h1" : "h2";   // the map page uses h1; a section inside another page uses h2

/* ---------- UI text ---------- */
const T = {
  en: {
    eyebrow: "Ecosystem", title: "Israel's life-sciences map",
    lede: n => `${n} companies, incubators and research organisations in biotech, pharma and foodtech. Pick a field, a region or a company to see who works near whom.`,
    search: "Search company, field or city", view: "View", vmap: "Map", vtab: "Table", lang: "Language",
    filterBy: "Filter by field", showAll: "Show all fields", listAria: "Company list and details",
    stageAria: "Map of Israel with company locations. Arrow keys to pan, plus and minus to zoom, zero to reset. Every company is also in the list and the table view.",
    hint: "Arrows to pan, + and − to zoom, 0 to reset", bySize: "Size by headcount", sure: "Verified location only",
    zin: "Zoom in", zout: "Zoom out", zreset: "Show the whole country", regionsAria: "Jump to region",
    all: n => `All ${n} organisations`, some: (a, n) => `${a} of ${n} organisations`, byName: "Sorted by name", searchFor: q => `Search: "${q}"`,
    none: "No organisations match these filters.", clear: "Clear filters", noLoc: "No location",
    back: "Back to list", field: "Field", location: "Location", staff: "Employees", stage: "Stage", listed: "Listed on", founded: "Founded",
    certainty: "Location certainty", notMapped: "Not shown on the map", showOnMap: "Show on map", website: "Company website", linkedin: "LinkedIn", newTab: "opens in a new tab",
    cert: { high: "Verified location", medium: "Likely location", check: "Location to verify", abroad: "Operates outside Israel" },
    orgs: n => `${n} organisations`, area: c => `${c} area`,
    caption: n => `${n} organisations. Click a column heading to sort.`,
    cols: { name: "Name", field: "Field", city: "City", size: "Employees", stage: "Stage", founded: "Founded" },
    foot: (m, n) => `${m} of ${n} are on the map. Organisations based abroad or with an unknown location appear in the list and the table.`,
    updated: "Nucleate Israel, updated December 2026.", missing: "Missing a company? Tell us",
    failed: "The map didn't load. Every company is still available in the list and the table view.",
    regions: { all: "Whole country", north: "North & Galilee", haifa: "Haifa & Krayot", sharon: "Sharon", dan: "Tel Aviv & Gush Dan", rehovot: "Rehovot & Ness Ziona", jlm: "Jerusalem", south: "Negev & South" },
    loading: "Loading the map…"
  },
  he: {
    eyebrow: "אקוסיסטם", title: "מפת מדעי החיים בישראל",
    lede: n => `${n} חברות, חממות וגופי מחקר בתחומי הביוטק, הפארמה והפודטק. בחרו תחום, אזור או חברה כדי לראות מי עובד ליד מי.`,
    search: "חיפוש חברה, תחום או עיר", view: "תצוגה", vmap: "מפה", vtab: "טבלה", lang: "שפה",
    filterBy: "סינון לפי תחום", showAll: "הצגת כל התחומים", listAria: "רשימת חברות ופרטים",
    stageAria: "מפת ישראל עם מיקומי החברות. מקשי חצים להזזה, פלוס ומינוס לזום, אפס לאיפוס. כל החברות זמינות גם ברשימה שבצד ובתצוגת הטבלה.",
    hint: "חצים להזזה, פלוס ומינוס לזום, אפס לאיפוס", bySize: "גודל לפי מספר עובדים", sure: "רק מיקום מאומת",
    zin: "התקרבות", zout: "התרחקות", zreset: "הצגת כל הארץ", regionsAria: "קפיצה לאזור",
    all: n => `כל ${n} הגופים`, some: (a, n) => `${a} גופים מתוך ${n}`, byName: "ממוינים לפי שם", searchFor: q => `חיפוש: "${q}"`,
    none: "אין גופים שמתאימים לסינון הזה.", clear: "ניקוי הסינון", noLoc: "ללא מיקום",
    back: "חזרה לרשימה", field: "תחום", location: "מיקום", staff: "עובדים", stage: "שלב", listed: "נסחרת ב", founded: "שנת הקמה",
    certainty: "ודאות מיקום", notMapped: "לא ממוקם על המפה", showOnMap: "הצגה על המפה", website: "לאתר החברה", linkedin: "לינקדאין", newTab: "נפתח בלשונית חדשה",
    cert: { high: "מיקום מאומת", medium: "מיקום סביר", check: "מיקום לאימות", abroad: "פועלת מחוץ לישראל" },
    orgs: n => `${n} גופים`, area: c => `${c} והסביבה`,
    caption: n => `${n} גופים, לחיצה על כותרת ממיינת`,
    cols: { name: "שם", field: "תחום", city: "עיר", size: "עובדים", stage: "שלב", founded: "הקמה" },
    foot: (m, n) => `${m} מתוך ${n} ממוקמות על המפה. החברות שפועלות מחוץ לישראל או שמיקומן לא ידוע מופיעות ברשימה ובטבלה.`,
    updated: "Nucleate Israel, מעודכן לדצמבר 2026.", missing: "חסרה חברה? ספרו לנו",
    failed: "המפה לא נטענה. כל החברות זמינות ברשימה ובתצוגת הטבלה.",
    regions: { all: "כל הארץ", north: "צפון וגליל", haifa: "חיפה והקריות", sharon: "השרון", dan: "תל אביב וגוש דן", rehovot: "רחובות ונס ציונה", jlm: "ירושלים", south: "נגב ודרום" },
    loading: "טוען את המפה…"
  }
};
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
let lang = store.get("nbm-lang") === "he" ? "he" : "en";
const t = () => T[lang];
const tx = (d, f) => (d[lang] && d[lang][f]) || "";

/* Category palette: Okabe–Ito (colour-blind safe) + a distinct shape per category, so colour is never the only cue. Do not theme these. */
const STYLE = {
  pharma: { c: "#0072B2", sym: d3.symbolCircle }, cgt: { c: "#CC79A7", sym: d3.symbolDiamond }, ai: { c: "#009E9E", sym: d3.symbolTriangle },
  dx: { c: "#D55E00", sym: d3.symbolSquare }, food: { c: "#2E9E44", sym: d3.symbolWye }, regen: { c: "#E69F00", sym: d3.symbolStar },
  tools: { c: "#6B7C84", sym: d3.symbolCross }
};
const SIZE = { "1-10": 1, "11-50": 2, "51-200": 3, "201-500": 4, "500+": 5, "501+": 5 };
const sizeOf = d => SIZE[(d.size.en || "").split(" ")[0]] || 1;
const esc = s => String(s ?? "").replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
const ICON_SEARCH = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ICON_FIT = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ICON_BACK = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

const REGIONS = [
  { id: "all" },
  { id: "home", b: [[34.25, 30.72], [35.85, 33.33]], hidden: true },
  { id: "north", b: [[34.95, 32.55], [35.85, 33.35]] },
  { id: "haifa", b: [[34.92, 32.62], [35.2, 32.9]] },
  { id: "sharon", b: [[34.78, 32.12], [35.0, 32.5]] },
  { id: "dan", b: [[34.74, 31.98], [34.92, 32.18]] },
  { id: "rehovot", b: [[34.74, 31.84], [34.86, 31.96]] },
  { id: "jlm", b: [[35.05, 31.70], [35.30, 31.86]] },
  { id: "south", b: [[34.5, 30.5], [35.3, 31.7]] }
];

/* ---------- skeleton ---------- */
root.innerHTML = `
  <header class="nbm-hd">
    <div><div class="eyebrow" data-t="eyebrow"></div><${HTAG} id="nbm-title" data-t="title"></${HTAG}><p class="nbm-lede" id="nbm-lede"></p></div>
    <div class="nbm-tools">
      <div class="nbm-search" role="search">
        <label for="nbm-q" class="nbm-sr" data-t="search"></label>
        <input id="nbm-q" type="search" autocomplete="off">${ICON_SEARCH}
      </div>
      <div class="nbm-seg" role="group" id="nbm-viewgrp">
        <button type="button" id="nbm-vmap" aria-pressed="true" data-t="vmap"></button>
        <button type="button" id="nbm-vtab" aria-pressed="false" data-t="vtab"></button>
      </div>
      <div class="nbm-seg" role="group" id="nbm-langgrp">
        <button type="button" data-lang="en" lang="en">EN</button>
        <button type="button" data-lang="he" lang="he">עב</button>
      </div>
    </div>
  </header>
  <ul class="nbm-cats" id="nbm-cats"></ul>
  <div class="nbm-card">
    <div class="nbm-body">
      <aside class="nbm-panel" id="nbm-panel">
        <div class="nbm-listview" id="nbm-listview">
          <div class="nbm-ph"><p class="nbm-count" id="nbm-count" aria-live="polite"></p><p class="nbm-scope" id="nbm-scope"></p></div>
          <ul class="nbm-list" id="nbm-list"><li class="nbm-empty" data-t="loading"></li></ul>
        </div>
        <div id="nbm-detail" class="nbm-detail" hidden tabindex="-1"></div>
      </aside>
      <div class="nbm-stage" id="nbm-stage" tabindex="0" role="region" aria-roledescription="map">
        <svg class="nbm-map" id="nbm-svg" aria-hidden="true"></svg>
        <div class="nbm-hint" aria-hidden="true" data-t="hint"></div>
        <div class="nbm-opts" id="nbm-opts">
          <label><input type="checkbox" id="nbm-size"> <span data-t="bySize"></span></label>
          <label><input type="checkbox" id="nbm-sure"> <span data-t="sure"></span></label>
        </div>
        <div class="nbm-ctl" id="nbm-ctl">
          <button type="button" id="nbm-zin">+</button>
          <button type="button" id="nbm-zout">−</button>
          <button type="button" id="nbm-zreset">${ICON_FIT}</button>
        </div>
        <div class="nbm-regions" id="nbm-regions" role="group"></div>
        <div class="nbm-tip" id="nbm-tip" aria-hidden="true"></div>
        <div class="nbm-tablewrap" id="nbm-table" hidden></div>
      </div>
    </div>
    <div class="nbm-ft"><span id="nbm-foot"></span><span><span data-t="updated"></span> <a href="mailto:israel@nucleate.org" data-t="missing"></a></span></div>
  </div>`;
root.setAttribute("aria-labelledby", "nbm-title");
const $ = s => root.querySelector(s);

/* ---------- state ---------- */
let CATS = [], CAT = {}, ALL = [], shown = [];
const st = { on: new Set(), q: "", region: "all", sure: false, bySize: false, sel: null, view: "map", sort: ["name", 1] };

/* ---------- language ---------- */
function applyLang() {
  root.lang = lang; root.dir = lang === "he" ? "rtl" : "ltr";
  root.querySelectorAll("[data-t]").forEach(el => { const v = t()[el.dataset.t]; if (typeof v === "string") el.textContent = v; });
  $("#nbm-q").placeholder = t().search;
  $("#nbm-viewgrp").setAttribute("aria-label", t().view);
  $("#nbm-langgrp").setAttribute("aria-label", t().lang);
  root.querySelectorAll("#nbm-langgrp button").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $("#nbm-cats").setAttribute("aria-label", t().filterBy);
  $("#nbm-panel").setAttribute("aria-label", t().listAria);
  $("#nbm-stage").setAttribute("aria-label", t().stageAria);
  $("#nbm-regions").setAttribute("aria-label", t().regionsAria);
  $("#nbm-zin").setAttribute("aria-label", t().zin); $("#nbm-zout").setAttribute("aria-label", t().zout); $("#nbm-zreset").setAttribute("aria-label", t().zreset);
  if (!ALL.length) return;
  $("#nbm-lede").textContent = t().lede(ALL.length);
  $("#nbm-foot").textContent = t().foot(ALL.filter(d => d.lat != null).length, ALL.length);
  renderCats(); renderRegions(); renderList();
  if (st.view === "table") renderTable();
  if (st.sel != null) openDetail(st.sel, false, true);
  if (gRoot) drawAll();
}
root.querySelector("#nbm-langgrp").addEventListener("click", e => {
  const b = e.target.closest("button[data-lang]"); if (!b || b.dataset.lang === lang) return;
  lang = b.dataset.lang; store.set("nbm-lang", lang); applyLang(); b.focus();
});

/* ---------- helpers ---------- */
function symPath(id, area) { return d3.symbol(STYLE[id].sym, area)(); }
function swatch(id, px = 14) {
  const a = px * px * .55;
  return `<svg width="${px}" height="${px}" viewBox="${-px / 2} ${-px / 2} ${px} ${px}" aria-hidden="true"><path d="${symPath(id, a)}" fill="${STYLE[id].c}" stroke="var(--nbm-surface)" stroke-width="1"/></svg>`;
}
const catLabel = id => CAT[id].label[lang];
// only http(s) links from the data file are shown
const safeUrl = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } };
function linksHtml(d) {
  const ext = (href, label) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}<span class="nbm-sr"> (${esc(t().newTab)})</span> <span aria-hidden="true">↗</span></a>`;
  const web = safeUrl(d.url), li = safeUrl(d.linkedin);
  if (!web && !li) return "";
  return `<p class="nbm-web">${web ? ext(web, t().website) + ` <span class="nbm-host" dir="ltr">${esc(hostOf(web))}</span>` : ""}${li ? ext(li, t().linkedin) : ""}</p>`;
}
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
const placeLabel = d => d.place ? d.place[lang] : "";

/* ---------- filtering ---------- */
const norm = s => (s || "").toLocaleLowerCase();
function inRegion(d) {
  if (st.region === "all") return true;
  if (d.lat == null) return false;
  const b = REGIONS.find(r => r.id === st.region).b;
  return d.lon >= b[0][0] && d.lon <= b[1][0] && d.lat >= b[0][1] && d.lat <= b[1][1];
}
function matches(d) {
  if (!st.on.has(d.cat)) return false;
  if (st.sure && d.certainty !== "high") return false;
  if (st.q) { const q = norm(st.q); if (!d._search.includes(q)) return false; }
  return true;
}
function compute() { shown = ALL.filter(d => matches(d) && inRegion(d)); }

/* ---------- category buttons ---------- */
const catUl = $("#nbm-cats");
function renderCats() {
  catUl.innerHTML = CATS.map(c => `<li><button type="button" class="nbm-cat" aria-pressed="${st.on.has(c.id)}" data-c="${c.id}">${swatch(c.id, 16)}<span>${esc(c.label[lang])}</span><span class="nbm-n">${ALL.filter(d => d.cat === c.id).length}</span></button></li>`).join("")
    + `<li><button type="button" class="nbm-reset" ${st.on.size === CATS.length ? "hidden" : ""}>${esc(t().showAll)}</button></li>`;
}
catUl.addEventListener("click", e => {
  if (e.target.closest(".nbm-reset")) { st.on = new Set(CATS.map(c => c.id)); syncCats(); update(); catUl.querySelector(".nbm-cat").focus(); return; }
  const b = e.target.closest(".nbm-cat"); if (!b) return;
  const id = b.dataset.c;
  // first click isolates a category; later clicks toggle
  if (st.on.size === CATS.length) st.on = new Set([id]);
  else if (st.on.has(id)) { st.on.delete(id); if (!st.on.size) st.on = new Set(CATS.map(c => c.id)); }
  else st.on.add(id);
  syncCats(); update();
});
function syncCats() {
  catUl.querySelectorAll(".nbm-cat").forEach(b => b.setAttribute("aria-pressed", st.on.has(b.dataset.c)));
  const r = catUl.querySelector(".nbm-reset"); if (r) r.hidden = st.on.size === CATS.length;
}

/* ---------- search + options ---------- */
let qt; $("#nbm-q").addEventListener("input", e => { clearTimeout(qt); qt = setTimeout(() => { st.q = e.target.value.trim(); update(); }, 120); });
$("#nbm-sure").addEventListener("change", e => { st.sure = e.target.checked; update(); });
$("#nbm-size").addEventListener("change", e => { st.bySize = e.target.checked; if (gRoot) drawMarks(); });

/* ---------- list ---------- */
const listEl = $("#nbm-list");
function renderList() {
  const arr = [...shown].sort((a, b) => a.name.localeCompare(b.name, "en"));
  $("#nbm-count").textContent = arr.length === ALL.length ? t().all(arr.length) : t().some(arr.length, ALL.length);
  const parts = [];
  if (st.region !== "all") parts.push(t().regions[st.region]);
  if (st.on.size < CATS.length) parts.push([...st.on].map(catLabel).join(", "));
  if (st.q) parts.push(t().searchFor(st.q));
  $("#nbm-scope").textContent = parts.length ? parts.join(" | ") : t().byName;
  if (!arr.length) {
    listEl.innerHTML = `<li class="nbm-empty">${esc(t().none)} <button type="button" id="nbm-clear">${esc(t().clear)}</button></li>`;
    $("#nbm-clear").onclick = clearAll; return;
  }
  listEl.innerHTML = arr.map(d => `<li><button type="button" data-id="${d.id}">${swatch(d.cat, 14)}<span><span class="nbm-nm" dir="auto">${esc(d.name)}</span><span class="nbm-sub">${esc(tx(d, "field"))}, ${esc(tx(d, "city") || t().cert[d.certainty] || t().noLoc)}</span></span></button></li>`).join("");
}
listEl.addEventListener("click", e => { const b = e.target.closest("button[data-id]"); if (b) openDetail(+b.dataset.id, true); });
listEl.addEventListener("mouseover", e => { const b = e.target.closest("button[data-id]"); hot(b ? +b.dataset.id : null); });
listEl.addEventListener("focusin", e => { const b = e.target.closest("button[data-id]"); hot(b ? +b.dataset.id : null); });
listEl.addEventListener("mouseleave", () => hot(null));
function clearAll() {
  st.on = new Set(CATS.map(c => c.id)); st.q = ""; st.sure = false; st.region = "all";
  $("#nbm-q").value = ""; $("#nbm-sure").checked = false; syncCats(); syncRegions(); update(); zoomTo("all");
  $("#nbm-q").focus();
}

/* ---------- detail ---------- */
const detailEl = $("#nbm-detail"), listView = $("#nbm-listview");
function openDetail(id, fly, keepFocus) {
  const d = ALL[id]; st.sel = id;
  const city = tx(d, "city"), reg = tx(d, "region");
  const rows = [
    [t().location, city ? `${city}${reg && d.he.region !== "לא ידוע" ? ", " + reg : ""}` : t().notMapped],
    [t().staff, d.size[lang]], [t().stage, tx(d, "stage")], [t().listed, d.exchange[lang]], [t().founded, d.founded]
  ].filter(r => r[1]);
  detailEl.innerHTML = `
    <button type="button" class="nbm-back" id="nbm-back">${ICON_BACK}${esc(t().back)}</button>
    <h3 id="nbm-dt" dir="auto">${esc(d.name)}</h3>
    <span class="nbm-tag">${swatch(d.cat, 16)}${esc(catLabel(d.cat))}</span>
    ${tx(d, "desc") ? `<p class="nbm-desc">${esc(tx(d, "desc"))}</p>` : ""}
    ${linksHtml(d)}
    <dl><dt>${esc(t().field)}</dt><dd>${esc(tx(d, "field"))}</dd>${rows.map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}
      <dt>${esc(t().certainty)}</dt><dd><span class="nbm-cert ${d.certainty}">${esc(t().cert[d.certainty])}</span></dd></dl>
    ${d.lat != null ? `<button type="button" class="nbm-locate" id="nbm-loc">${esc(t().showOnMap)}</button>` : ""}
    ${tx(d, "note") ? `<p class="nbm-note">${esc(tx(d, "note"))}</p>` : ""}`;
  listView.style.display = "none"; detailEl.hidden = false;
  detailEl.setAttribute("aria-labelledby", "nbm-dt");
  if (!keepFocus) { detailEl.focus({ preventScroll: true }); detailEl.scrollTop = 0; }
  $("#nbm-back").onclick = closeDetail;
  const loc = $("#nbm-loc"); if (loc) loc.onclick = () => { setView("map"); flyTo(d); };
  if (fly && d.lat != null && st.view === "map" && zoom) flyTo(d, true);
  if (gRoot) drawMarks();
}
function closeDetail() {
  const prev = st.sel; st.sel = null; detailEl.hidden = true; listView.style.display = "flex"; if (gRoot) drawMarks();
  const b = listEl.querySelector(`button[data-id="${prev}"]`); if (b) b.focus();
}
root.addEventListener("keydown", e => { if (e.key === "Escape" && st.sel != null) closeDetail(); });

/* ---------- regions ---------- */
const regEl = $("#nbm-regions");
function renderRegions() {
  regEl.innerHTML = REGIONS.filter(r => !r.hidden).map(r => `<button type="button" data-r="${r.id}" aria-pressed="${r.id === st.region}">${esc(t().regions[r.id])}</button>`).join("");
}
regEl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; st.region = b.dataset.r; syncRegions(); update(); zoomTo(st.region); });
function syncRegions() { regEl.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.r === st.region)); }

/* ---------- view toggle + table ---------- */
function setView(v) {
  st.view = v;
  $("#nbm-vmap").setAttribute("aria-pressed", v === "map"); $("#nbm-vtab").setAttribute("aria-pressed", v === "table");
  $("#nbm-table").hidden = v !== "table";
  regEl.style.display = $("#nbm-ctl").style.display = $("#nbm-opts").style.display = v === "table" ? "none" : "";
  if (v === "table") renderTable();
}
$("#nbm-vmap").onclick = () => setView("map"); $("#nbm-vtab").onclick = () => setView("table");
const COLS = ["name", "field", "city", "size", "stage", "founded"];
function cell(d, k) {
  if (k === "name") return d.name; if (k === "size") return d.size[lang]; if (k === "founded") return d.founded;
  return tx(d, k);
}
function renderTable() {
  const [k, dir] = st.sort;
  const val = d => k === "size" ? (d.size.en ? sizeOf(d) : 0) : k === "founded" ? (+d.founded || 0) : cell(d, k);
  const blank = v => v === "" || v === 0 || v == null;
  const arr = [...shown].sort((a, b) => {
    const x = val(a), y = val(b);
    if (blank(x) !== blank(y)) return blank(x) ? 1 : -1;   // empty cells always sort last
    return (typeof x === "number" ? x - y : String(x).localeCompare(String(y), lang)) * dir;
  });
  $("#nbm-table").innerHTML = `<table><caption>${esc(t().caption(arr.length))}</caption><thead><tr>${COLS.map(c => `<th scope="col" aria-sort="${c === k ? (dir > 0 ? "ascending" : "descending") : "none"}"><button type="button" data-k="${c}">${esc(t().cols[c])}${c === k ? `<span aria-hidden="true">${dir > 0 ? "▲" : "▼"}</span>` : ""}</button></th>`).join("")}</tr></thead>
  <tbody>${arr.map(d => `<tr><td><button type="button" data-id="${d.id}" dir="auto">${esc(d.name)}</button></td><td>${swatch(d.cat, 12)} ${esc(tx(d, "field"))}</td><td>${esc(tx(d, "city") || "—")}</td><td>${esc(d.size[lang])}</td><td>${esc(tx(d, "stage"))}</td><td>${esc(d.founded)}</td></tr>`).join("")}</tbody></table>`;
}
$("#nbm-table").addEventListener("click", e => {
  const h = e.target.closest("th button"); if (h) { const k = h.dataset.k; st.sort = [k, st.sort[0] === k ? -st.sort[1] : 1]; renderTable(); $(`#nbm-table th button[data-k="${k}"]`).focus(); return; }
  const b = e.target.closest("button[data-id]"); if (b) openDetail(+b.dataset.id, false);
});

/* ---------- map ---------- */
const stage = $("#nbm-stage"), svg = d3.select($("#nbm-svg")), tip = $("#nbm-tip");
let homeT = null, lastK = 1, W = 0, H = 0, proj, path, zoom, gRoot, gLand, gClu, gMk, gLbl, ring, curK = 1, resizeObs = null;
const CLUSTER_K = 3.2;   // below this zoom: one aggregate per city; above: individual organisations

function build(topo) {
  const land = topojson.feature(topo, topo.objects.countries).features;
  const il = land.filter(f => f.id === "376");
  gRoot = svg.append("g"); gLand = gRoot.append("g"); gClu = gRoot.append("g"); gMk = gRoot.append("g"); gLbl = gRoot.append("g");
  ring = gRoot.append("circle").attr("class", "ring").attr("r", 0);
  function layout() {
    const r = stage.getBoundingClientRect(); W = r.width; H = r.height; if (!W || !H) return false;
    svg.attr("viewBox", `0 0 ${W} ${H}`);
    proj = d3.geoMercator().fitExtent([[30, 30], [W - 30, H - 60]], { type: "FeatureCollection", features: il });
    path = d3.geoPath(proj);
    gLand.selectAll("path").data(land).join("path").attr("class", f => f.id === "376" ? "il" : "country").attr("d", path);
    ALL.forEach(d => { if (d.lat != null) { [d.px, d.py] = proj([d.lon, d.lat]); [d.cx, d.cy] = proj([d.plon, d.plat]); } });
    zoom = d3.zoom().scaleExtent([.9, 60]).translateExtent([[-W * .5, -H * .5], [W * 1.5, H * 1.5]]).on("zoom", ev => {
      gRoot.attr("transform", ev.transform); const k = ev.transform.k; const cross = (k >= CLUSTER_K) !== (curK >= CLUSTER_K); curK = k;
      if (cross || (k < CLUSTER_K && Math.abs(Math.log(k / lastK)) > .18)) { lastK = k; drawAll(); } else rescale();
    });
    svg.call(zoom).on("dblclick.zoom", null);
    drawAll();
    return true;
  }
  if (!layout()) return;
  svg.call(zoom.transform, boxT(REGIONS.find(r => r.id === "home").b, .95)); homeT = d3.zoomTransform(svg.node());
  let rt;
  resizeObs = new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => {
    const r = stage.getBoundingClientRect(); if (Math.abs(r.width - W) < 2 && Math.abs(r.height - H) < 2) return;
    const tr = d3.zoomTransform(svg.node()); if (layout()) svg.call(zoom.transform, tr);
  }, 150); });
  resizeObs.observe(stage);
}

function clusters() {
  // one bucket per place, then greedily merge buckets whose bubbles would overlap on screen at the current zoom
  const m = new Map();
  shown.forEach(d => { if (d.lat == null) return; const key = d.place.he; let c = m.get(key); if (!c) { c = { k: key, px: d.cx, py: d.cy, items: [], by: {}, names: [placeLabel(d)] }; m.set(key, c); } c.items.push(d); c.by[d.cat] = (c.by[d.cat] || 0) + 1; });
  const places = [...m.values()].sort((a, b) => b.items.length - a.items.length), out = [];
  places.forEach(c => {
    const hit = out.find(o => Math.hypot((o.px - c.px) * curK, (o.py - c.py) * curK) < (cr(o.items.length) + cr(c.items.length)) * .72);
    if (hit) { hit.items.push(...c.items); hit.keys.push(c.k); hit.names.push(...c.names); for (const k in c.by) hit.by[k] = (hit.by[k] || 0) + c.by[k]; }
    else out.push({ ...c, items: [...c.items], by: { ...c.by }, keys: [c.k], names: [...c.names] });
  });
  out.forEach(o => { o.key = o.keys.join("|"); o.label = o.names.length > 1 ? t().area(o.names[0]) : o.names[0]; });
  return out;
}
function drawAll() { drawClusters(); drawMarks(); drawLabels(); }
function rescale() { // keep marks a constant screen size while zooming
  const k = curK;
  gClu.selectAll(".clu").attr("transform", c => `translate(${c.px},${c.py}) scale(${1 / k})`);
  gMk.selectAll(".mk").attr("transform", d => `translate(${d.px},${d.py}) scale(${1 / k})`);
  gLbl.selectAll("text").attr("transform", c => `translate(${c.px},${c.py}) scale(${1 / k})`);
  const s = st.sel != null ? ALL[st.sel] : null;
  if (s && s.lat != null && k >= CLUSTER_K) ring.attr("cx", s.px).attr("cy", s.py).attr("r", 13 / k).attr("stroke-width", 2.5 / k); else ring.attr("r", 0);
}
const cr = n => 6 + Math.sqrt(n) * 2.4;
function drawClusters() {
  const data = curK < CLUSTER_K ? clusters() : [];
  const pie = d3.pie().sort(null).value(e => e[1]);
  const g = gClu.selectAll(".clu").data(data, c => c.key).join(enter => {
    const e = enter.append("g").attr("class", "clu");
    e.append("g").attr("class", "donut"); e.append("circle").attr("class", "core"); e.append("text"); return e;
  });
  g.each(function (c) {
    const r = cr(c.items.length), sel = d3.select(this);
    const arcs = pie(CATS.filter(x => c.by[x.id]).map(x => [x.id, c.by[x.id]]));
    sel.select(".donut").selectAll("path").data(arcs).join("path").attr("d", d3.arc().innerRadius(r * .62).outerRadius(r)).attr("fill", a => STYLE[a.data[0]].c).attr("stroke-width", 1);
    sel.select(".core").attr("r", r * .62);
    sel.select("text").text(c.items.length).attr("font-size", Math.max(11, r * .62) + "px");
  });
  g.on("click", (ev, c) => { ev.stopPropagation(); zoomToBox(c.items); })
    .on("mousemove", (ev, c) => showTip(ev, c.label, `${t().orgs(c.items.length)}${c.names.length > 1 ? ": " + c.names.join(", ") : ""}`)).on("mouseleave", hideTip);
  rescale();
}
function drawMarks() {
  const data = curK >= CLUSTER_K ? shown.filter(d => d.lat != null) : [];
  const g = gMk.selectAll(".mk").data(data, d => d.id).join(e => { const x = e.append("g").attr("class", "mk"); x.append("path"); return x; });
  g.classed("unsure", d => d.certainty === "check").classed("sel", d => d.id === st.sel)
    .select("path").attr("d", d => symPath(d.cat, st.bySize ? 36 + sizeOf(d) * sizeOf(d) * 22 : 110)).attr("fill", d => STYLE[d.cat].c);
  g.sort((a, b) => (a.id === st.sel) - (b.id === st.sel));
  g.on("click", (ev, d) => { ev.stopPropagation(); openDetail(d.id, false); })
    .on("mousemove", (ev, d) => { showTip(ev, d.name, `${tx(d, "field")}, ${tx(d, "city")}`); hot(d.id, true); })
    .on("mouseleave", () => { hideTip(); hot(null); });
  rescale();
}
function drawLabels() {
  // label the larger bubbles: try above, then beside on either side; skip if every spot collides
  const placed = [], top = [];
  const src0 = curK < CLUSTER_K ? clusters() : [];
  src0.forEach(c => { const r = cr(c.items.length), x = c.px * curK, y = c.py * curK; placed.push([x - r, y - r, x + r, y + r]); });
  const hit = box => placed.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]));
  (curK < CLUSTER_K ? src0.filter(c => c.items.length >= 6) : placePts()).forEach(c => {
    const w = c.label.length * 7, r = c.city ? 16 : cr(c.items.length), x = c.px * curK, y = c.py * curK;
    const opts = [
      { dx: 0, dy: -(r + 6), a: "middle", box: [x - w / 2, y - r - 20, x + w / 2, y - r - 4] },
      { dx: -(r + 5), dy: 4, a: "end", box: [x - r - 6 - w, y - 8, x - r - 4, y + 8] },
      { dx: r + 5, dy: 4, a: "start", box: [x + r + 4, y - 8, x + r + 6 + w, y + 8] }];
    const o = opts.find(o => !hit(o.box)); if (!o) return;
    placed.push(o.box); top.push({ ...c, o });
  });
  // labels are laid out left-to-right in screen space (direction ltr + unicode-bidi plaintext keeps Hebrew glyph order correct)
  gLbl.selectAll("text").data(top, c => c.key + lang).join("text").attr("class", "city-lbl").attr("direction", "ltr")
    .attr("text-anchor", c => c.o.a).attr("x", c => c.o.dx).attr("y", c => c.o.dy).attr("font-size", "13px").text(c => c.label);
  rescale();
}
function placePts() {
  const m = new Map();
  shown.forEach(d => { if (d.lat == null) return; const k = d.place.he; if (!m.has(k)) m.set(k, { key: "c:" + k, label: placeLabel(d), px: d.cx, py: d.cy, city: 1, items: [] }); m.get(k).items.push(d); });
  return [...m.values()].sort((a, b) => b.items.length - a.items.length);
}
function hot(id, fromMap) {
  if (gMk) gMk.selectAll(".mk").classed("hot", d => d.id === id);
  listEl.querySelectorAll("button.hot").forEach(b => b.classList.remove("hot"));
  if (id != null && fromMap) { const b = listEl.querySelector(`button[data-id="${id}"]`); if (b) b.classList.add("hot"); }
}
function showTip(ev, a, b) {
  const r = stage.getBoundingClientRect();
  tip.innerHTML = `<span dir="auto">${esc(a)}</span><small>${esc(b)}</small>`;
  tip.style.left = (ev.clientX - r.left) + "px"; tip.style.top = (ev.clientY - r.top) + "px"; tip.classList.add("on");
}
function hideTip() { tip.classList.remove("on"); }

const dur = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650;
function zoomToBox(items) {
  const xs = items.map(d => d.px), ys = items.map(d => d.py);
  const [x0, x1, y0, y1] = [d3.min(xs), d3.max(xs), d3.min(ys), d3.max(ys)];
  const w = Math.max(x1 - x0, 6), h = Math.max(y1 - y0, 6);
  const k = Math.max(CLUSTER_K + .1, Math.min(60, .8 / Math.max(w / W, h / H)));
  svg.transition().duration(dur()).call(zoom.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2));
}
function boxT(b, fill) {
  const p0 = proj([b[0][0], b[1][1]]), p1 = proj([b[1][0], b[0][1]]);
  const k = Math.min(60, fill / Math.max((p1[0] - p0[0]) / W, (p1[1] - p0[1]) / H));
  return d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-(p0[0] + p1[0]) / 2, -(p0[1] + p1[1]) / 2);
}
function zoomTo(id) {
  if (!zoom) return;
  const tr = id === "all" ? (homeT || d3.zoomIdentity) : boxT(REGIONS.find(r => r.id === id).b, .9);
  svg.transition().duration(dur()).call(zoom.transform, tr);
}
function flyTo(d, keep) {
  if (!zoom) return;
  const k = Math.max(keep ? curK : 0, 14);
  svg.transition().duration(dur()).call(zoom.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-d.px, -d.py));
}
$("#nbm-zin").onclick = () => zoom && svg.transition().duration(dur() / 2).call(zoom.scaleBy, 1.6);
$("#nbm-zout").onclick = () => zoom && svg.transition().duration(dur() / 2).call(zoom.scaleBy, 1 / 1.6);
$("#nbm-zreset").onclick = () => { st.region = "all"; syncRegions(); update(); zoomTo("all"); };
stage.addEventListener("keydown", e => {
  if (e.target !== stage || !zoom) return;
  const step = 60, m = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
  if (m) { e.preventDefault(); svg.transition().duration(dur() / 3).call(zoom.translateBy, m[0] / curK, m[1] / curK); }
  else if (e.key === "+" || e.key === "=") { e.preventDefault(); $("#nbm-zin").click(); }
  else if (e.key === "-") { e.preventDefault(); $("#nbm-zout").click(); }
  else if (e.key === "0") { e.preventDefault(); $("#nbm-zreset").click(); }
});

/* ---------- update ---------- */
function update() { compute(); renderList(); if (st.view === "table") renderTable(); if (gRoot) drawAll(); }

/* ---------- load ---------- */
applyLang();
async function getJSON(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status); return r.json(); }
function start() {
  const data = getJSON(BASE + "israel-biotech.json");
  const topo = getJSON(BASE + "israel-region.topo.json");
  data.then(doc => {
    CATS = doc.categories; CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
    ALL = doc.companies.filter(d => STYLE[d.cat]).map((d, i) => ({
      ...d, id: i,
      _search: norm([d.name, d.he.field, d.en.field, d.he.city, d.en.city, d.he.desc, d.en.desc, d.he.region, d.en.region, d.he.note, d.en.note].join(" | "))
    }));
    st.on = new Set(CATS.map(c => c.id));
    // deep link from other pages: map.html?cat=food,ai shows only those categories
    try {
      const want = (new URLSearchParams(location.search).get("cat") || "").split(",").filter(id => CAT[id]);
      if (want.length) st.on = new Set(want);
    } catch (e) {}
    compute(); applyLang();
    return topo.then(build).catch(err => {
      console.warn("[ecosystem map]", err);
      stage.insertAdjacentHTML("beforeend", `<p class="nbm-msg">${esc(t().failed)}</p>`);
    });
  }).catch(err => {
    console.warn("[ecosystem map]", err);
    listEl.innerHTML = `<li class="nbm-empty">${esc(t().failed)}</li>`;
  });
}
// Load the data only when the section is about to scroll into view
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "800px 0px" });
  io.observe(root);
} else start();
})();
