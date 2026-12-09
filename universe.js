/* Biotech universe: an interactive "sun" of biotech fields + a leading-questions quiz.
   Content (fields, sub-fields, questions, answer weights) lives in biotech-universe.json.
   Language choice is shared with the ecosystem map (localStorage key "nbm-lang"). */
(() => {
"use strict";
const root = document.getElementById("u");
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

const T = {
  en: {
    eyebrow: "Biotech universe", title: "Find your place in biotech",
    lede: "Biotechnology is ten big fields and dozens of specialties. Explore the whole sun, or answer 7 short questions and we'll point you to the fields that fit you best.",
    explore: "Explore the whole sun", quiz: "Help me choose", quizTime: "2 min",
    lang: "Language", wholeSun: "Show the whole sun", labels: "Sub-field names", bigger: "Full-size sun", smaller: "Fit to screen",
    core: "BIOTECHNOLOGY", coreHint: "tap a field",
    welcomeH: "How to use the sun", welcome: ["Each ray is one field of biotechnology. Tap it to read what it's about.", "The small dots around it are its sub-fields.", "Not sure where to start? Answer a few questions and the sun will light up the fields that suit you."],
    startQuiz: "Start the questions", fieldOf: (i, n) => `Field ${i} of ${n}`, close: "Back to the whole sun",
    fit: "You might love it if", inside: "What's inside", prev: "Previous field", next: "Next field",
    mapBtn: n => n ? `See ${n} companies on the ecosystem map` : "See these companies on the ecosystem map",
    qOf: (i, n) => `Question ${i} of ${n}`, back: "Back", skip: "Skip", seeResults: "See my results",
    resH: "Your top matches", resLede: "Based on your answers, these fields fit you best. Tap one to read about it.",
    because: "Because you said", match: "match", readMore: "Read about it", retake: "Start over", showOnSun: "Show all on the sun",
    resNote: "This is a starting point, not a verdict. Read about each field, and talk to people who work in it.",
    yourMatch: (r, p) => `Your #${r} match · ${p}%`, noAnswers: "Answer at least one question to see results.",
    allH: "All fields at a glance", allLede: "The whole universe as a list. Tap any field to open it.",
    failed: "The biotech universe didn't load. Refresh the page to try again.", liveHint: "The sun lights up as you answer."
  },
  he: {
    eyebrow: "יקום הביוטק", title: "מצאו את המקום שלכם בביוטק",
    lede: "ביוטכנולוגיה היא עשרה תחומים גדולים ועשרות התמחויות. אפשר לשוטט בכל השמש, או לענות על 7 שאלות קצרות ולגלות אילו תחומים הכי מתאימים לכם.",
    explore: "לראות את כל השמש", quiz: "עזרו לי לבחור", quizTime: "2 דק'",
    lang: "שפה", wholeSun: "הצגת כל השמש", labels: "שמות תתי-התחומים", bigger: "שמש בגודל מלא", smaller: "התאמה למסך",
    core: "ביוטכנולוגיה", coreHint: "בחרו תחום",
    welcomeH: "איך משתמשים בשמש", welcome: ["כל קרן היא תחום אחד בביוטכנולוגיה. לחצו עליה כדי לקרוא עליו.", "הנקודות הקטנות סביבה הן תתי-התחומים.", "לא בטוחים מאיפה להתחיל? ענו על כמה שאלות והשמש תאיר את התחומים שמתאימים לכם."],
    startQuiz: "להתחלת השאלות", fieldOf: (i, n) => `תחום ${i} מתוך ${n}`, close: "חזרה לכל השמש",
    fit: "זה יכול להתאים לכם אם", inside: "מה יש בפנים", prev: "התחום הקודם", next: "התחום הבא",
    mapBtn: n => n ? `${n} חברות במפת האקוסיסטם` : "לחברות במפת האקוסיסטם",
    qOf: (i, n) => `שאלה ${i} מתוך ${n}`, back: "חזרה", skip: "דילוג", seeResults: "לתוצאות שלי",
    resH: "ההתאמות הכי טובות שלכם", resLede: "לפי התשובות שלכם, אלה התחומים שהכי מתאימים לכם. לחצו על תחום כדי לקרוא עליו.",
    because: "כי עניתם", match: "התאמה", readMore: "לקריאה על התחום", retake: "להתחיל מחדש", showOnSun: "להציג על השמש",
    resNote: "זו נקודת התחלה, לא פסק דין. קראו על כל תחום ודברו עם אנשים שעובדים בו.",
    yourMatch: (r, p) => `התאמה #${r} שלכם · ${p}%`, noAnswers: "ענו לפחות על שאלה אחת כדי לראות תוצאות.",
    allH: "כל התחומים במבט אחד", allLede: "כל היקום כרשימה. לחצו על תחום כדי לפתוח אותו.",
    failed: "יקום הביוטק לא נטען. רעננו את הדף ונסו שוב.", liveHint: "השמש מאירה ככל שאתם עונים."
  }
};
let lang = store.get("nbm-lang") === "he" ? "he" : "en";
const t = () => T[lang];
const L = o => (o && (o[lang] ?? o.en)) || "";

let F = [], Q = [], byId = {}, counts = null;
const st = { mode: "explore", sel: null, sub: null, answers: [], qi: 0, done: false, labels: true, big: false };

/* ---------- scoring ---------- */
function scores() {
  const out = Object.fromEntries(F.map(f => [f.id, { score: 0, max: 0, why: [] }]));
  Q.forEach((q, qi) => {
    const a = st.answers[qi]; if (a == null) return;
    const opt = q.options[a]; if (!Object.keys(opt.w).length) return;   // "not sure" counts as skipped
    F.forEach(f => {
      const s = out[f.id], top = Math.max(0, ...q.options.map(o => o.w[f.id] || 0));
      s.max += top; s.score += opt.w[f.id] || 0;
      if ((opt.w[f.id] || 0) >= 2) s.why.push({ w: opt.w[f.id], text: L(opt) });
    });
  });
  const list = F.map(f => { const s = out[f.id]; const pct = s.max ? Math.round(100 * s.score / s.max) : 0; return { id: f.id, pct, score: s.score, why: s.why.sort((a, b) => b.w - a.w) }; });
  list.sort((a, b) => b.pct - a.pct || b.score - a.score);
  return list;
}
const answered = () => st.answers.filter(a => a != null).length;
const ranked = () => (st.done && answered()) ? scores().slice(0, 3) : [];

/* ---------- skeleton ---------- */
function skeleton() {
  root.innerHTML = `
  <section class="uhd">
    <div><div class="eyebrow" id="u-eyebrow"></div><h1 id="u-title"></h1><p class="ulede" id="u-lede"></p></div>
    <div class="useg" role="group" id="u-lang"><button type="button" data-lang="en" lang="en">EN</button><button type="button" data-lang="he" lang="he">עב</button></div>
  </section>
  <div class="umode" role="tablist" id="u-mode">
    <button type="button" role="tab" id="u-tab-explore" data-mode="explore"></button>
    <button type="button" role="tab" id="u-tab-quiz" data-mode="quiz"></button>
  </div>
  <div class="ugrid" id="u-grid">
    <div class="sunbox" id="u-sunbox">
      <div class="suntools">
        <button type="button" class="chipbtn" id="u-whole"></button>
        <label class="chipbtn tog" id="u-labwrap"><input type="checkbox" id="u-labels" checked> <span id="u-labtxt"></span></label>
        <button type="button" class="chipbtn" id="u-big" aria-pressed="false"></button>
      </div>
      <div class="sunscroll" id="u-scroll"><svg class="sun" id="u-sun" viewBox="-590 -590 1180 1180" role="group"></svg></div>
    </div>
    <aside class="upanel" id="u-panel" tabindex="-1" aria-live="polite"></aside>
  </div>
  <section class="uall"><h2 id="u-allh"></h2><p class="ulede" id="u-alll"></p><ul class="allgrid" id="u-all"></ul></section>`;
}
const $ = s => root.querySelector(s);

/* ---------- geometry ---------- */
const R = { core: 100, ring: 214, node: 64, dot: 318, lab: 334 };
const N = () => F.length;
const ang = i => (-90 + (360 / N()) * (i + 0.5)) * Math.PI / 180;       // field 0 just right of 12 o'clock
const SUBSTEP = 6.6 * Math.PI / 180;
const pol = (r, a) => [+(r * Math.cos(a)).toFixed(1), +(r * Math.sin(a)).toFixed(1)];
function wrapWords(s, max) {
  const out = []; let line = "";
  for (const w of s.split(/\s+/)) { if (line && (line + " " + w).length > max) { out.push(line); line = w; } else line = line ? line + " " + w : w; }
  if (line) out.push(line); return out;
}

function drawSun() {
  const svg = $("#u-sun"); const n = N(); const wedge = Math.PI / n * 0.92;
  let h = `<defs>
    <radialGradient id="u-core" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#1D4A7A"/><stop offset="1" stop-color="#0E2240"/></radialGradient>
    <radialGradient id="u-halo"><stop offset="0" stop-color="var(--gold)" stop-opacity=".28"/><stop offset=".55" stop-color="var(--gold)" stop-opacity=".07"/><stop offset="1" stop-color="var(--gold)" stop-opacity="0"/></radialGradient>
  </defs>
  <circle r="${R.lab + 40}" class="halo" fill="url(#u-halo)"/>
  <circle r="${R.dot}" class="orbit"/>`;
  F.forEach((f, i) => {
    const a = ang(i), [nx, ny] = pol(R.ring, a);
    const [w1x, w1y] = pol(R.core + 6, a - wedge), [w2x, w2y] = pol(R.core + 6, a + wedge), [w3x, w3y] = pol(R.dot + 14, a + wedge), [w4x, w4y] = pol(R.dot + 14, a - wedge);
    let g = `<g class="fld" data-id="${f.id}" style="--c:${f.color}">
      <path class="wedge" d="M${w1x},${w1y} A${R.core + 6},${R.core + 6} 0 0 1 ${w2x},${w2y} L${w3x},${w3y} A${R.dot + 14},${R.dot + 14} 0 0 0 ${w4x},${w4y}Z"/>`;
    const [rx1, ry1] = pol(R.core + 4, a), [rx2, ry2] = pol(R.ring - R.node, a);
    g += `<line class="ray" x1="${rx1}" y1="${ry1}" x2="${rx2}" y2="${ry2}"/>`;
    f.subs.forEach((s, j) => {
      const sa = a + (j - (f.subs.length - 1) / 2) * SUBSTEP;
      const [ex, ey] = pol(R.ring + R.node, a + (j - (f.subs.length - 1) / 2) * SUBSTEP * 0.9), [dx, dy] = pol(R.dot, sa), [lx, ly] = pol(R.lab, sa);
      const deg = sa * 180 / Math.PI, right = Math.cos(sa) >= 0;
      const label = L(s).s || L(s).name;
      g += `<g class="sub" data-sub="${j}"><line class="twig" x1="${ex}" y1="${ey}" x2="${dx}" y2="${dy}"/><circle class="dot" cx="${dx}" cy="${dy}" r="7"/>
        <text class="sublbl" direction="ltr" transform="translate(${lx},${ly}) rotate(${(right ? deg : deg + 180).toFixed(1)})" text-anchor="${right ? "start" : "end"}" dy=".34em">${esc(label)}</text></g>`;
    });
    const lines = wrapWords(L(f).short, lang === "he" ? 10 : 11).slice(0, 3);
    const longest = Math.max(...lines.map(l => l.length));
    const fs = Math.max(16, Math.min(23, Math.round(118 / (longest * (lang === "he" ? 0.5 : 0.56)))));
    const y0 = -((lines.length - 1) * fs * 1.08) / 2;
    g += `<g class="node" role="button" tabindex="0" aria-label="${esc(L(f).name)}" transform="translate(${nx},${ny})">
      <circle class="disc" r="${R.node}"/>
      <text class="nlbl" direction="ltr" text-anchor="middle" style="font-size:${fs}px">${lines.map((l, k) => `<tspan x="0" y="${(y0 + k * fs * 1.08).toFixed(1)}" dy=".35em">${esc(l)}</tspan>`).join("")}</text>
      <g class="badge" transform="translate(${(R.node * 0.72).toFixed(1)},${(-R.node * 0.72).toFixed(1)})"><circle r="21"/><text text-anchor="middle" dy=".36em"></text></g>
    </g></g>`;
    h += g;
  });
  // core with small sun rays
  let rays = ""; for (let k = 0; k < 40; k++) { const a = k * Math.PI / 20, [x1, y1] = pol(R.core + 3, a), [x2, y2] = pol(R.core + (k % 2 ? 11 : 20), a); rays += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }
  h += `<g class="core" role="button" tabindex="0" id="u-core-btn"><g class="corerays">${rays}</g><circle r="${R.core}" fill="url(#u-core)"/>
    <text class="coretxt" direction="ltr" text-anchor="middle" y="-4" style="font-size:${lang === "he" ? 25 : 21}px">${esc(t().core)}</text>
    <text class="corehint" direction="ltr" text-anchor="middle" y="26">${esc(t().coreHint)}</text></g>`;
  svg.innerHTML = h;
  svg.setAttribute("aria-label", t().title);
}

/* ---------- state → sun ---------- */
function paintSun() {
  const svg = $("#u-sun"); const top = ranked(); const live = st.mode === "quiz" && !st.done && answered() ? scores() : null;
  svg.classList.toggle("has-sel", st.sel != null);
  svg.classList.toggle("has-rank", top.length > 0 && st.sel == null);
  svg.classList.toggle("nolabels", !st.labels);
  svg.querySelectorAll(".fld").forEach(g => {
    const id = g.dataset.id; const r = top.findIndex(x => x.id === id);
    g.classList.toggle("on", st.sel === id);
    g.classList.toggle("ranked", r >= 0);
    const b = g.querySelector(".badge"); b.style.display = r >= 0 ? "" : "none"; b.querySelector("text").textContent = r >= 0 ? r + 1 : "";
    const lv = live ? live.find(x => x.id === id) : null;
    g.style.setProperty("--glow", lv ? (lv.pct / 100).toFixed(2) : "0");
    g.classList.toggle("live", !!live);
    g.querySelectorAll(".sub").forEach(s => s.classList.toggle("hit", st.sel === id && st.sub === +s.dataset.sub));
  });
  $("#u-whole").hidden = st.sel == null && !top.length;
}

/* ---------- panel ---------- */
const mapHref = f => "map.html?cat=" + f.map.join(",");
function countFor(f) { return counts ? f.map.reduce((n, c) => n + (counts[c] || 0), 0) : 0; }
function loadCounts() {
  if (counts) return Promise.resolve();
  return fetch("israel-biotech.json").then(r => r.json()).then(d => { counts = {}; d.companies.forEach(c => { counts[c.cat] = (counts[c.cat] || 0) + 1; }); }).catch(() => { counts = {}; });
}

function panelWelcome() {
  return `<div class="pcard welcome"><h2>${esc(t().welcomeH)}</h2><ol>${t().welcome.map(w => `<li>${esc(w)}</li>`).join("")}</ol>
    <button type="button" class="btn pri" data-go="quiz">${esc(t().startQuiz)} →</button></div>`;
}
function panelField() {
  const i = F.findIndex(f => f.id === st.sel), f = F[i]; const top = ranked(); const r = top.findIndex(x => x.id === f.id);
  const prev = F[(i - 1 + N()) % N()], next = F[(i + 1) % N()];
  return `<article class="pcard field" style="--c:${f.color}">
    <div class="fhead"><span class="fnum">${esc(t().fieldOf(i + 1, N()))}</span><button type="button" class="xbtn" data-act="close" aria-label="${esc(t().close)}" title="${esc(t().close)}">✕</button></div>
    ${r >= 0 ? `<span class="mpill">★ ${esc(t().yourMatch(r + 1, top[r].pct))}</span>` : ""}
    <h2 id="u-fname">${esc(L(f).name)}</h2>
    <p class="intro">${esc(L(f).intro)}</p>
    <p class="fit"><b>${esc(t().fit)}</b> ${esc(L(f).fit)}</p>
    <h3>${esc(t().inside)}</h3>
    <ul class="subs">${f.subs.map((s, j) => `<li class="${st.sub === j ? "hit" : ""}"><b>${esc(L(s).name)}</b><span>${esc(L(s).desc)}</span></li>`).join("")}</ul>
    <div class="mapbox"><a class="btn pri" href="${esc(mapHref(f))}">${esc(t().mapBtn(countFor(f)))} →</a>${f.mapNote ? `<p>${esc(L(f.mapNote))}</p>` : ""}</div>
    <nav class="fnav"><button type="button" class="btn ghost" data-sel="${prev.id}">‹ ${esc(L(prev).short)}</button><button type="button" class="btn ghost" data-sel="${next.id}">${esc(L(next).short)} ›</button></nav>
  </article>`;
}
function panelQuiz() {
  const n = Q.length, q = Q[st.qi], a = st.answers[st.qi];
  return `<div class="pcard quizc">
    <div class="qtop"><span>${esc(t().qOf(st.qi + 1, n))}</span><span class="qlive">${esc(t().liveHint)}</span></div>
    <div class="qbar" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${st.qi}"><i style="width:${(100 * st.qi / n).toFixed(0)}%"></i></div>
    <h2 id="u-q">${esc(L(q).q)}</h2><p class="qhint">${esc(L(q).hint)}</p>
    <div class="opts" role="radiogroup" aria-labelledby="u-q">${q.options.map((o, k) => `<button type="button" role="radio" aria-checked="${a === k}" class="opt" data-opt="${k}"><span class="rd" aria-hidden="true"></span>${esc(L(o))}</button>`).join("")}</div>
    <div class="qfoot"><button type="button" class="btn ghost" data-act="qback" ${st.qi ? "" : "disabled"}>‹ ${esc(t().back)}</button>
      ${st.qi === n - 1 ? `<button type="button" class="btn pri" data-act="finish">${esc(t().seeResults)}</button>` : `<button type="button" class="btn ghost" data-act="skip">${esc(t().skip)} ›</button>`}</div>
  </div>`;
}
function panelResults() {
  const top = ranked();
  if (!top.length) return `<div class="pcard"><p>${esc(t().noAnswers)}</p><button type="button" class="btn pri" data-act="retake">${esc(t().retake)}</button></div>`;
  return `<div class="pcard results"><h2>${esc(t().resH)}</h2><p class="qhint">${esc(t().resLede)}</p>
    <ol class="res">${top.map((r, k) => { const f = byId[r.id]; const why = [...new Set(r.why.map(w => w.text))].slice(0, 2);
      return `<li style="--c:${f.color}"><button type="button" class="resbtn" data-sel="${f.id}">
        <span class="rk">${k + 1}</span><span class="rbody"><b>${esc(L(f).name)}</b>
        <span class="pbar"><i style="width:${r.pct}%"></i></span><span class="pct">${r.pct}% ${esc(t().match)}</span>
        ${why.length ? `<span class="why">${esc(t().because)}: ${why.map(w => `“${esc(w)}”`).join(" · ")}</span>` : ""}</span><span class="go" aria-hidden="true">›</span></button></li>`; }).join("")}</ol>
    <p class="rnote">${esc(t().resNote)}</p>
    <div class="qfoot"><button type="button" class="btn ghost" data-act="retake">↺ ${esc(t().retake)}</button><button type="button" class="btn" data-act="tosun">${esc(t().showOnSun)}</button></div></div>`;
}
function renderPanel() {
  const p = $("#u-panel");
  p.innerHTML = st.sel != null ? panelField() : st.mode === "quiz" ? (st.done ? panelResults() : panelQuiz()) : panelWelcome();
}

/* ---------- list of all fields ---------- */
function renderAll() {
  $("#u-all").innerHTML = F.map(f => `<li style="--c:${f.color}"><button type="button" data-sel="${f.id}" class="allcard">
    <b>${esc(L(f).name)}</b><span class="allsubs">${f.subs.map(s => `<span>${esc(L(s).s || L(s).name)}</span>`).join("")}</span></button></li>`).join("");
}

/* ---------- text + language ---------- */
function applyText() {
  root.lang = lang; root.dir = lang === "he" ? "rtl" : "ltr";
  $("#u-eyebrow").textContent = t().eyebrow; $("#u-title").textContent = t().title; $("#u-lede").textContent = t().lede;
  $("#u-tab-explore").textContent = t().explore;
  $("#u-tab-quiz").innerHTML = `${esc(t().quiz)} <small>${esc(t().quizTime)}</small>`;
  $("#u-lang").setAttribute("aria-label", t().lang);
  root.querySelectorAll("#u-lang button").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $("#u-whole").textContent = "☀ " + t().wholeSun; $("#u-labtxt").textContent = t().labels;
  $("#u-big").textContent = st.big ? t().smaller : t().bigger;
  $("#u-allh").textContent = t().allH; $("#u-alll").textContent = t().allLede;
  document.title = t().eyebrow + " · Nucleate – Technion Branch";
}
function render() {
  root.querySelectorAll("#u-mode button").forEach(b => { const on = b.dataset.mode === st.mode; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
  $("#u-grid").dataset.mode = st.mode;
  renderPanel(); paintSun();
}
function all() { applyText(); drawSun(); renderAll(); render(); }

/* ---------- actions ---------- */
const narrow = () => matchMedia("(max-width: 979px)").matches;
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function reveal(el) { if (!el) return; const r = el.getBoundingClientRect(); if (r.top < 70 || r.top > innerHeight * 0.6) el.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" }); }
function setHash() { const h = st.sel ? "#" + st.sel : st.mode === "quiz" ? "#quiz" : ""; try { history.replaceState(null, "", location.pathname + location.search + h); } catch (e) {} }

function select(id, sub = null, scroll = true) {
  if (!byId[id]) return;
  st.sel = id; st.sub = sub; render(); setHash();
  loadCounts().then(() => { if (st.sel === id) { const a = $("#u-panel .mapbox a"); if (a) a.textContent = t().mapBtn(countFor(byId[id])) + " →"; } });
  if (scroll && narrow()) reveal($("#u-panel"));
  const h = $("#u-fname"); if (h && !narrow()) h.setAttribute("tabindex", "-1");
}
function whole() { st.sel = null; st.sub = null; if (st.mode === "quiz" && st.done) st.mode = "explore"; render(); setHash(); }
function setMode(m) {
  st.mode = m; st.sel = null; st.sub = null;
  if (m === "quiz" && st.done && !answered()) { st.done = false; st.qi = 0; }
  render(); setHash();
  if (narrow()) reveal($("#u-mode"));
}
function saveQuiz() { store.set("nbu-quiz", JSON.stringify({ a: st.answers, d: st.done, q: st.qi })); }
function answer(k) {
  st.answers[st.qi] = k; saveQuiz(); paintSun();
  root.querySelectorAll(".opt").forEach(b => b.setAttribute("aria-checked", +b.dataset.opt === k));
  setTimeout(() => { if (st.qi < Q.length - 1) st.qi++; else st.done = true; saveQuiz(); render(); focusPanel(); }, reduce() ? 0 : 260);
}
function focusPanel() { const h = $("#u-panel h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } if (narrow()) reveal($("#u-panel")); }

function wire() {
  root.addEventListener("click", e => {
    const el = e.target.closest("button, [data-sel], .fld, .core, a"); if (!el) return;
    if (el.closest("#u-lang") && el.dataset.lang) { if (el.dataset.lang !== lang) { lang = el.dataset.lang; store.set("nbm-lang", lang); all(); el.focus(); } return; }
    if (el.dataset.mode) { setMode(el.dataset.mode); return; }
    if (el.dataset.go === "quiz") { setMode("quiz"); focusPanel(); return; }
    if (el.dataset.sel) { select(el.dataset.sel); if (el.closest(".uall")) reveal(narrow() ? $("#u-panel") : $("#u-mode")); return; }
    if (el.dataset.opt != null) { answer(+el.dataset.opt); return; }
    const act = el.dataset.act;
    if (act === "close") { whole(); return; }
    if (act === "qback") { st.qi = Math.max(0, st.qi - 1); render(); focusPanel(); return; }
    if (act === "skip") { st.answers[st.qi] = null; st.qi++; saveQuiz(); render(); focusPanel(); return; }
    if (act === "finish") { st.done = true; saveQuiz(); render(); focusPanel(); return; }
    if (act === "retake") { st.answers = []; st.qi = 0; st.done = false; st.mode = "quiz"; st.sel = null; saveQuiz(); render(); focusPanel(); return; }
    if (act === "tosun") { st.mode = "explore"; st.sel = null; render(); setHash(); if (narrow()) reveal($("#u-sunbox")); return; }
    if (el.id === "u-whole") { whole(); return; }
    if (el.id === "u-big") { st.big = !st.big; el.setAttribute("aria-pressed", st.big); el.textContent = st.big ? t().smaller : t().bigger; $("#u-sunbox").classList.toggle("big", st.big);
      if (st.big) { const sc = $("#u-scroll"); requestAnimationFrame(() => { sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2 * (lang === "he" ? -1 : 1); }); } return; }
    if (el.classList.contains("core")) { whole(); return; }
    const fld = el.closest(".fld");
    if (fld) { const sub = e.target.closest(".sub"); if (st.sel === fld.dataset.id && !sub && e.target.closest(".node")) { whole(); return; } select(fld.dataset.id, sub ? +sub.dataset.sub : null); }
  });
  root.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches(".node, .core")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); return; }
    if (e.key === "Escape" && st.sel != null) { whole(); return; }
    // arrow keys move around the sun
    if (e.target.matches(".node") && /^Arrow(Left|Right|Up|Down)$/.test(e.key)) {
      e.preventDefault(); const i = F.findIndex(f => f.id === e.target.closest(".fld").dataset.id);
      const j = (i + (/Right|Down/.test(e.key) ? 1 : -1) + N()) % N(); $(`.fld[data-id="${F[j].id}"] .node`).focus();
    }
    // tabs: arrow keys switch
    if (e.target.closest("#u-mode") && /^Arrow(Left|Right)$/.test(e.key)) { const m = st.mode === "explore" ? "quiz" : "explore"; setMode(m); $(`#u-tab-${m}`).focus(); }
  });
  $("#u-labels").addEventListener("change", e => { st.labels = e.target.checked; paintSun(); });
  // auto-hide sub-field names when the sun is drawn small (phones), unless the full-size view is on
  const sun = $("#u-sun");
  if ("ResizeObserver" in window) new ResizeObserver(() => { const small = !st.big && sun.getBoundingClientRect().width < 600; sun.classList.toggle("small", small);
    // phones: crop to the rays, the sub-field names are in the panel and the list below
    sun.setAttribute("viewBox", small ? "-345 -345 690 690" : "-590 -590 1180 1180"); $("#u-labwrap").hidden = small; $("#u-big").hidden = !small && !st.big; }).observe(sun);
  addEventListener("hashchange", fromHash);
}
function fromHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (byId[h]) select(h, null, false); else if (h === "quiz") { st.mode = "quiz"; render(); }
}

/* ---------- load ---------- */
fetch("biotech-universe.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
  F = d.fields; Q = d.questions; byId = Object.fromEntries(F.map(f => [f.id, f]));
  try { const s = JSON.parse(store.get("nbu-quiz") || "null"); if (s && Array.isArray(s.a)) { st.answers = s.a.slice(0, Q.length); st.done = !!s.d; st.qi = Math.min(Q.length - 1, s.q || 0); } } catch (e) {}
  skeleton(); wire(); all(); fromHash();
}).catch(err => { console.warn("[biotech universe]", err); root.innerHTML = `<p class="ulede" style="padding:40px 0">${esc(T[lang].failed)}</p>`; });
})();
