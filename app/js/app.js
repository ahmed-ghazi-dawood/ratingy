// Ratingy: a movie list for two. Both people rate every movie they watch together.
import { $, NAMES, haveNames, whose, memory, fmt, esc, toast, tileHtml, gradCss, scoreColor } from "./util.js";
import { hasTmdb, tmdb, details, fromResult, safeImg, sized, posterImg } from "./tmdb.js";
import { both, avgOf, gapOf, disagree, verdictOf, shortVerdict, sameMovie, imdbUrl, watchUrl, readMovie } from "./movie.js";
import { paletteOf, glowFor, logoIsDark, setLogo } from "./colours.js";
import { fetchWikiquoteLines } from "./lines.js";
import { startFloatingQuotes } from "./floating.js";
import { challenges, taskHtml } from "./challenges.js";
import { setupGame, canPlay } from "./game.js";
import { setupRow } from "./rows.js";
import { drawReceipt } from "./receipt.js";
import { openStore } from "./store.js";
import { loadMovies, searchCatalog, recommend, notOnLists, firstMovies, sampleMovies, sampleWatchlist } from "./catalog.js?v=3";
import { setupSpot } from "./spot.js";
import { welcome } from "./welcome.js";

sessionStorage.removeItem("again"); // everything arrived (see the end of index.html)

// ---------- desktop shell ----------
const inShell = typeof window.NL_PORT !== "undefined" && window.Neutralino;
if (inShell) {
  Neutralino.init();
  Neutralino.events.on("windowClose", () => Neutralino.app.exit());
}
function openExternal(url) {
  if (!/^https:\/\/(www\.)?(imdb\.com|themoviedb\.org)\//.test(url)) return;
  if (inShell) Neutralino.os.open(url); else window.open(url, "_blank", "noopener");
}

// ---------- state ----------
const state = { movies: [], watch: [], sort: memory.get("sort", "new"), filter: "all", q: "", loaded: false };
let editing = null, viewing = null, draft = null;
const scores = { A: null, B: null };

function putNames() {
  document.querySelectorAll("[data-name]").forEach((el) => { el.textContent = NAMES[el.dataset.name]; });
  document.querySelectorAll("[data-average]").forEach((el) => { el.textContent = `${whose(NAMES[el.dataset.average])} average`; });
  $("rA").setAttribute("aria-label", `${whose(NAMES.a)} score`);
  $("rB").setAttribute("aria-label", `${whose(NAMES.b)} score`);
}
putNames();

// the background slowly takes on the colours of the recently rated movies, one after another
let ambientTimer = 0, ambientIdx = 0;
function setAmbient(p) { p.forEach((colour, i) => $("ambient").style.setProperty(`--amb${i + 1}`, colour)); }
function startAmbient(movies) {
  clearInterval(ambientTimer);
  if (!movies.length) return;
  const step = async () => setAmbient(await paletteOf(movies[ambientIdx++ % movies.length]));
  step();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) ambientTimer = setInterval(step, 9000);
}

document.addEventListener("load", (e) => { if (e.target.tagName === "IMG") e.target.classList.add("ready"); }, true);
// a picture that doesn't load is tried twice more, because the internet may have dropped for a moment
document.addEventListener("error", (e) => {
  const im = e.target, tries = Number(im.dataset?.tries || 0);
  if (im.tagName !== "IMG" || im.dataset.own) return;
  if (tries >= 2) { im.hidden = true; return; }
  im.dataset.tries = tries + 1;
  setTimeout(() => { const url = im.src; im.removeAttribute("src"); im.src = url; }, 2000 * (tries + 1));
}, true);

// ---------- wall ----------
function renderBoard() {
  const ms = state.movies;
  const A = ms.filter((m) => m.a != null), B = ms.filter((m) => m.b != null);
  const mean = (arr, k) => (arr.length ? arr.reduce((s, m) => s + m[k], 0) / arr.length : null);
  const best = (arr, k) => arr.reduce((b, m) => (!b || m[k] > b[k] ? m : b), null);
  const a = mean(A, "a"), b = mean(B, "b");
  const fa = best(A, "a"), fb = best(B, "b");
  const bothCount = ms.filter(both).length, agreed = ms.filter((m) => verdictOf(m)[0] === "agree").length;
  $("sFilms").textContent = ms.length;
  $("sFilmsHint").textContent = `${bothCount} rated by both`;
  $("sAvgA").textContent = a == null ? "–" : fmt(a);
  $("sAvgAHint").textContent = fa ? `Favourite: ${fa.title}` : "No scores yet";
  $("sAvgAHint").title = fa ? `${fa.title} (${fmt(fa.a)})` : "";
  $("sAvgB").textContent = b == null ? "–" : fmt(b);
  $("sAvgBHint").textContent = fb ? `Favourite: ${fb.title}` : "No scores yet";
  $("sAvgBHint").title = fb ? `${fb.title} (${fmt(fb.b)})` : "";
  $("sMatch").textContent = bothCount ? Math.round((agreed / bothCount) * 100) + "%" : "–";
  $("sMatchHint").textContent = bothCount ? `Agreed on ${agreed} of ${bothCount}` : "Rate a movie together";
}

// newest ten, as a slowly moving row at the top; the list is doubled so the loop is seamless
let recentKey = "";
function renderRecent() {
  const recent = state.movies.slice().sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0)).slice(0, 10);
  const key = recent.map((m) => [m.id, m.a, m.b, m.backdrop, m.logo].join(":")).join("|");
  if (key === recentKey) return;
  recentKey = key;
  $("recent").hidden = recent.length < 3;
  const slide = (m, dup) => {
    const bd = sized(m.backdrop, "w780");
    return `<button class="slide" type="button" data-id="${esc(m.id)}" ${dup ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${esc(m.title)}"`}>
      ${bd ? `<img src="${esc(bd)}" alt="" loading="lazy" decoding="async">` : `<div class="grad" style="position:absolute;inset:0;background:${gradCss(m.title)}"></div>`}
      <span class="cap">${m.logo ? `<img class="lg" src="${esc(m.logo)}" alt="${esc(m.title)}" data-logo="1">` : `<b>${esc(m.title)}</b>`}<span><span class="sa">${esc(NAMES.a)} ${fmt(m.a)}</span><span class="sb">${esc(NAMES.b)} ${fmt(m.b)}</span></span></span>
    </button>`;
  };
  $("track").innerHTML = recent.map((m) => slide(m, false)).join("") + recent.map((m) => slide(m, true)).join("");
  $("track").style.setProperty("--dur", recent.length * 6 + "s");
  $("track").querySelectorAll(".slide").forEach((el, i) => paletteOf(recent[i % recent.length]).then((p) => el.style.setProperty("--c", p[0])));
  $("track").querySelectorAll("img[data-logo]").forEach((el) => logoIsDark(el.getAttribute("src")).then((d) => el.classList.toggle("light", d)));
  startAmbient(recent);
}
$("track").addEventListener("click", (e) => {
  const s = e.target.closest(".slide"); if (s) openView(state.movies.find((m) => m.id === s.dataset.id));
});

function visible() {
  const q = state.q.trim().toLowerCase();
  let ms = state.movies.filter((m) => !q || m.title.toLowerCase().includes(q) || String(m.year || "").includes(q));
  if (state.filter !== "all") ms = ms.filter((m) => verdictOf(m)[0] === state.filter);
  // a fight needs both scores and a real difference
  if (state.sort === "gap") ms = ms.filter(disagree);
  // a shared ranking only makes sense for movies both people have scored
  if (state.sort === "top") ms = ms.filter(both);
  const byTitle = (x, y) => x.title.localeCompare(y.title);
  const by = {
    new: (x, y) => (y.addedAt || 0) - (x.addedAt || 0) || byTitle(x, y),
    top: (x, y) => avgOf(y) - avgOf(x) || byTitle(x, y),
    gap: (x, y) => Math.abs(gapOf(y)) - Math.abs(gapOf(x)) || byTitle(x, y),
    az: byTitle,
  }[state.sort];
  return ms.slice().sort(by);
}

function card(m) {
  const avg = avgOf(m);
  const [vk, vt] = verdictOf(m);
  const bar = (cls, name, val) => `
    <div class="bar ${cls}">
      <span class="nm">${esc(name)}</span>
      <span class="tr"><i style="width:${val == null ? 0 : val * 10}%"></i></span>
      <span class="v num ${val == null ? "none" : ""}">${val == null ? "–" : fmt(val)}</span>
    </div>`;
  return `
    <button class="card" type="button" data-id="${esc(m.id)}" aria-label="${esc(m.title)}">
      <div class="poster">
        ${tileHtml(m.title)}
        ${posterImg(m, "w342", 'loading="lazy" decoding="async"')}
      </div>
      <div class="info">
        <div class="hd">
          <div><div class="title">${esc(m.title)}</div><div class="year num">${esc(m.year || "")}</div></div>
          ${avg == null ? "" : `<span class="avgpill num" title="Average of both scores">${fmt(avg)}<small>avg</small></span>`}
        </div>
        <div class="bars">${bar("one", NAMES.a, m.a)}${bar("two", NAMES.b, m.b)}</div>
        <span class="verdict v-${vk}" title="${esc(vt)}">${esc(shortVerdict(m))}</span>
      </div>
    </button>`;
}

// ---------- challenges ----------
function renderChallenges() {
  const all = challenges(state.movies), done = all.filter((c) => c.done), todo = all.filter((c) => !c.done);
  $("chalCount").textContent = `${done.length} of ${all.length} done`;
  // closest to finishing first
  const next = todo.slice().sort((a, b) => b.val / b.goal - a.val / a.goal).slice(0, 4);
  $("chalRow").innerHTML = next.map(taskHtml).join("") || `<p class="hint-line">Every challenge is done. Legends.</p>`;
  if ($("chalDlg").open) fillChallenges();
}
function fillChallenges() {
  const all = challenges(state.movies);
  $("chalTodo").innerHTML = all.filter((c) => !c.done).sort((a, b) => b.val / b.goal - a.val / a.goal).map(taskHtml).join("") || `<p class="hint-line">Nothing left. Every challenge is done.</p>`;
  const done = all.filter((c) => c.done);
  $("chalDone").innerHTML = done.map(taskHtml).join("");
  $("chalDoneHead").hidden = !done.length;
}
$("chalAll").addEventListener("click", () => { fillChallenges(); $("chalDlg").showModal(); });
$("chalClose").addEventListener("click", () => $("chalDlg").close());
$("chalDlg").addEventListener("click", (e) => { if (e.target === $("chalDlg")) $("chalDlg").close(); });

// nothing rated yet: only the recommendations are there. Everything else comes in with the first movie.
function renderSections() {
  const any = state.movies.length > 0;
  document.querySelectorAll("[data-rated]").forEach((el) => { el.hidden = !any; });
  $("upnext").hidden = !any && !state.watch.length;
  $("gameTop").hidden = !canPlay();
  $("demoFill").hidden = state.movies.length > 3;
  $("tagLine").textContent = any ? "· every movie we've watched together, rated by both of us." : "· nothing rated yet. Start with a movie you've both seen.";
}

function render() {
  renderSections();
  renderBoard();
  renderRecent();
  renderChallenges();
  const list = visible();
  $("grid").innerHTML = list.map(card).join("");
  $("count").textContent = state.loaded ? `${list.length} of ${state.movies.length}` : "";
  const empty = $("empty");
  if (!state.loaded) { empty.hidden = false; return; }
  if (!state.movies.length) {
    empty.hidden = !$("foryou").hidden;
    empty.innerHTML = `<h2>No movies yet</h2><p>Press “Add a movie” to rate the first one.</p>`;
  } else if (!list.length) {
    empty.hidden = false;
    empty.innerHTML = state.sort === "gap" && !state.q && state.filter === "all"
      ? `<h2>No fights</h2><p>You agree on every movie you've both rated.</p>`
      : state.sort === "top" && !state.q && state.filter === "all"
        ? `<h2>Nothing to rank yet</h2><p>Top rated shows movies you've both scored.</p>`
        : `<h2>No matches</h2><p>Try a different search or filter.</p>`;
  } else empty.hidden = true;
  if (viewing && $("view").open) fillView(state.movies.find((m) => m.id === viewing));
}

$("q").addEventListener("input", (e) => { state.q = e.target.value; render(); });
function pressGroup(el, key) {
  el.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === state[key])));
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]"); if (!b) return;
    el.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    state[key] = b.dataset.v;
    memory.set("sort", state.sort);
    render();
  });
}
pressGroup($("sort"), "sort");
pressGroup($("filters"), "filter");
$("grid").addEventListener("click", (e) => {
  const c = e.target.closest(".card"); if (!c) return;
  openView(state.movies.find((m) => m.id === c.dataset.id));
});
$("addTop").addEventListener("click", () => openDialog(null));
$("fab").addEventListener("click", () => openDialog(null));

// ---------- movie page ----------
const view = $("view");
function setHero(imgEl, gradEl, posterEl, m) {
  const bd = sized(m.backdrop, "w1280");
  gradEl.style.background = gradCss(m.title);
  imgEl.classList.remove("ready");
  imgEl.hidden = !bd;
  if (bd) { if (imgEl.getAttribute("src") !== bd) imgEl.src = bd; else imgEl.classList.add("ready"); } else imgEl.removeAttribute("src");
  posterEl.innerHTML = tileHtml(m.title) + posterImg(m, "w342");
}
function fillView(m) {
  if (!m) { view.close(); return; }
  setHero($("vBd"), $("vGrad"), $("vPoster"), m);
  setLogo($("vLogo"), m);
  glowFor(view, m);
  $("vTitle").textContent = m.title;
  const avg = avgOf(m);
  $("vMeta").innerHTML = [m.year ? `<span class="num">${esc(m.year)}</span>` : "", m.kind === "series" ? "<span>Series</span>" : "",
    avg == null ? "" : `<span class="pill num">${fmt(avg)} average</span>`].filter(Boolean).join("");
  const plot = $("vPlot");
  plot.textContent = m.plot || "No story available.";
  plot.classList.toggle("none", !m.plot);
  const pane = (k, val) => {
    const el = $("v" + k);
    el.classList.toggle("none", val == null);
    el.innerHTML = val == null ? "Not rated yet" : `${fmt(val)}<small>/10</small>`;
    $("v" + k + "bar").style.width = (val == null ? 0 : val * 10) + "%";
    const box = el.closest(".pane");
    box.classList.toggle("unset", val == null);
    if (val == null) box.style.removeProperty("--pc"); else box.style.setProperty("--pc", scoreColor(val));
  };
  pane("A", m.a); pane("B", m.b);
  const [vk, vt] = verdictOf(m), g = gapOf(m);
  let line = "";
  if (disagree(m)) line = `${g > 0 ? NAMES.a : NAMES.b} scored it ${fmt(Math.abs(g))} higher`;
  else if (g != null) line = g === 0 ? "Exactly the same score" : `Only ${fmt(Math.abs(g))} apart`;
  $("vResult").innerHTML = `<span class="verdict v-${vk}">${esc(vt)}</span>${line ? `<span>${esc(line)}</span>` : ""}`;
  $("vImdb").textContent = m.imdb ? "IMDb ↗" : "Find on IMDb ↗";
}
function openView(m) {
  if (!m) return;
  viewing = m.id;
  document.body.classList.add("bg-paused"); // the background holds still while a movie page is open
  fillView(m);
  view.showModal();
  view.scrollTop = 0;
}
$("vClose").addEventListener("click", () => view.close());
view.addEventListener("click", (e) => { if (e.target === view) view.close(); });
view.addEventListener("close", () => { viewing = null; document.body.classList.remove("bg-paused"); });
$("vImdb").addEventListener("click", () => { const m = state.movies.find((x) => x.id === viewing); if (m) openExternal(imdbUrl(m)); });
$("vEdit").addEventListener("click", () => { const m = state.movies.find((x) => x.id === viewing); view.close(); openDialog(m); });

// where to watch: the movie's page on TMDB lists the services that have it in your country
const whereToWatch = (m) => { if (m) openExternal(watchUrl(m)); };
$("vWatch").addEventListener("click", () => whereToWatch(state.movies.find((x) => x.id === viewing)));

// ---------- share card ----------
const shareDlg = $("shareDlg");
let shareBlob = null, shareMovie = null, shareUrl = "";
async function openShare(m) {
  shareMovie = m; shareBlob = null;
  if (shareUrl) { URL.revokeObjectURL(shareUrl); shareUrl = ""; }
  $("shareImg").removeAttribute("src");
  $("shareSpin").hidden = false;
  $("shareCopy").disabled = $("shareSave").disabled = true;
  shareDlg.showModal();
  try {
    const order = state.movies.slice().sort((x, y) => x.addedAt - y.addedAt);
    const blob = await drawReceipt(m, order.findIndex((x) => x.id === m.id) + 1, order.length);
    if (shareMovie !== m || !blob) return;
    shareBlob = blob; shareUrl = URL.createObjectURL(blob);
    $("shareImg").src = shareUrl;
    $("shareCopy").disabled = $("shareSave").disabled = false;
  } catch {
    toast("Couldn't make the share card. Check your internet connection.");
  } finally { $("shareSpin").hidden = true; }
}
$("vShare").addEventListener("click", () => { const m = state.movies.find((x) => x.id === viewing); if (m) openShare(m); });
$("shareClose").addEventListener("click", () => shareDlg.close());
shareDlg.addEventListener("click", (e) => { if (e.target === shareDlg) shareDlg.close(); });
$("shareCopy").addEventListener("click", async () => {
  if (!shareBlob) return;
  try { await navigator.clipboard.write([new ClipboardItem({ "image/png": shareBlob })]); toast("Copied. Paste it with Ctrl+V"); }
  catch { toast("Couldn't copy the image. Use Save image instead."); }
});
$("shareSave").addEventListener("click", async () => {
  if (!shareBlob || !shareMovie) return;
  const name = `${shareMovie.title.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "movie"}-ratingy.png`;
  if (inShell) {
    try {
      const path = await Neutralino.os.showSaveDialog("Save share card", { defaultPath: name, filters: [{ name: "PNG image", extensions: ["png"] }] });
      if (!path) return;
      await Neutralino.filesystem.writeBinaryFile(/\.png$/i.test(path) ? path : path + ".png", await shareBlob.arrayBuffer());
      toast("Saved");
    } catch { toast("Couldn't save the image."); }
  } else {
    const a = document.createElement("a"); a.href = shareUrl; a.download = name; a.click();
  }
});

// ---------- add / edit window ----------
const dlg = $("dlg"), list = $("results"), titleIn = $("fTitle");
function setScore(k, v) {
  scores[k] = v;
  const box = $("s" + k), out = $("vf" + k);
  box.classList.toggle("unset", v == null);
  out.classList.toggle("none", v == null);
  out.innerHTML = v == null ? "Not rated<small class=\"how\">click the bar to rate</small>" : `${fmt(v)}<small>/10</small>`;
  if (v != null) $("r" + k).value = v;
  // not rated: an empty bar with no handle; rated: the bar fills up to the score
  $("r" + k).style.setProperty("--p", v == null ? "0%" : (v * 10) + "%");
  if (v == null) box.style.removeProperty("--pc"); else box.style.setProperty("--pc", scoreColor(v));
  box.querySelector("[data-clear]").hidden = v == null;
}
["A", "B"].forEach((k) => {
  const r = $("r" + k);
  r.addEventListener("input", () => setScore(k, parseFloat(r.value)));
  // clicking exactly where the hidden handle rests changes nothing, so still count that click as a score
  r.addEventListener("pointerup", () => { if (scores[k] == null) setScore(k, parseFloat(r.value)); });
});
dlg.querySelectorAll("[data-clear]").forEach((b) => b.addEventListener("click", () => setScore(b.dataset.clear, null)));
dlg.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });

function showStep(n) {
  $("step1").hidden = n !== 1;
  $("step2").hidden = n !== 2;
  dlg.setAttribute("aria-label", n === 1 ? "Add a movie" : (editing ? "Edit " : "Rate ") + (draft ? draft.title : ""));
}
function drawHero() {
  setHero($("aBd"), $("aGrad"), $("aPoster"), draft);
  setLogo($("aLogo"), draft);
  glowFor(dlg, draft);
  $("aTitle").textContent = draft.title;
  $("aYear").textContent = [draft.year, draft.kind === "series" ? "Series" : ""].filter(Boolean).join(" · ");
  $("aChange").hidden = !!editing;
}
function showErr(msg) { const e = $("err"); e.textContent = msg; e.hidden = false; }

// the search window has two jobs: rate a movie you watched, or put one in "Up next"
let addMode = "rate", fromWatchId = null;
function openDialog(m, mode = "rate") {
  editing = m ? m.id : null;
  addMode = m ? "rate" : mode;
  fromWatchId = null;
  $("step1").querySelector("h2").textContent = addMode === "watch" ? "Add to Up next" : "Add a movie";
  $("err").hidden = true;
  $("del").hidden = !m;
  $("delConfirm").hidden = true;
  if (m) {
    draft = { ...m };
    setScore("A", m.a);
    setScore("B", m.b);
    drawHero();
    showStep(2);
  } else {
    draft = null;
    setScore("A", null);
    setScore("B", null);
    titleIn.value = "";
    found = { local: [], remote: suggestions() };
    drawResults("");
    showStep(1);
  }
  dlg.showModal();
  if (!m) setTimeout(() => titleIn.focus(), 30);
}

let detailCtl = null;
function pick(d) {
  draft = { ...d };
  stopSearch();
  drawHero();
  showStep(2);
  $("rA").focus();
  // fetch the IMDb link and a clean banner while they rate
  if (detailCtl) detailCtl.abort();
  if (!d.tmdbId || !hasTmdb) return;
  const ctl = (detailCtl = new AbortController());
  details(d.tmdbType, d.tmdbId).then((x) => {
    if (ctl.signal.aborted || !draft || draft.tmdbId !== d.tmdbId) return;
    draft.imdb = x.imdb;
    draft.plot = x.plot || draft.plot;
    draft.poster = x.poster || draft.poster;
    draft.logo = x.logo;
    if (x.backdrop) draft.backdrop = x.backdrop;
    drawHero();
  }).catch(() => {});
}
$("aChange").addEventListener("click", () => {
  titleIn.value = draft ? draft.title : "";
  showStep(1);
  titleIn.focus();
  titleIn.dispatchEvent(new Event("input"));
});

// ---------- search while typing ----------
let found = { local: [], remote: [] }, active = -1, searchCtl = null, searchTimer = 0;
function stopSearch() {
  clearTimeout(searchTimer);
  if (searchCtl) { searchCtl.abort(); searchCtl = null; }
  $("spin").hidden = true;
}
// with nothing typed yet, the demo suggests a few movies it knows
const demoMovies = hasTmdb ? null : loadMovies();
const suggestions = () => (hasTmdb ? [] : notOnLists(state.movies, state.watch).slice(0, 6));
const options = () => [...list.querySelectorAll(".opt")];
function drawResults(msg) {
  const q = titleIn.value.trim();
  const parts = [];
  if (found.local.length) {
    parts.push(`<li class="grp" role="presentation">Already in your list</li>`);
    found.local.forEach((m, i) => {
      parts.push(`<li class="opt" role="option" id="opt-l${i}" data-src="l" data-i="${i}">
        <div class="pt">${tileHtml(m.title)}${posterImg(m, "w154")}</div>
        <div class="tx"><b>${esc(m.title)}</b><span>${esc(m.year || "")} · Open it</span></div></li>`);
    });
  }
  if (found.remote.length) {
    parts.push(`<li class="grp" role="presentation">${q.length < 2 ? "Some to try" : "Movies"}</li>`);
    found.remote.forEach((r, i) => {
      parts.push(`<li class="opt" role="option" id="opt-r${i}" data-src="r" data-i="${i}">
        <div class="pt">${tileHtml(r.title)}${posterImg(r, "w154")}</div>
        <div class="tx"><b>${esc(r.title)}</b><span>${esc(r.year || "Year unknown")}${r.kind === "series" ? " · Series" : ""}${inWatch(r) ? ' · <span class="tag-in">In Up next</span>' : ""}</span></div></li>`);
    });
  }
  if (q.length >= 2 && !found.remote.length) {
    parts.push(`<li class="opt typed" role="option" id="opt-t" data-src="t">
        <div class="pt"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></div>
        <div class="tx"><b>Add “${esc(q)}”</b><span>Not in the list? Add it as typed</span></div></li>`);
  }
  if (msg) parts.push(`<li class="msg" role="presentation">${esc(msg)}</li>`);
  list.innerHTML = parts.join("");
  titleIn.setAttribute("aria-expanded", String(options().length > 0));
  active = -1; titleIn.removeAttribute("aria-activedescendant");
  $("hint1").hidden = q.length >= 2 || found.remote.length > 0;
}
async function search(q) {
  if (searchCtl) searchCtl.abort();
  if (!hasTmdb) { // the demo searches its own list, which may still be on its way
    $("spin").hidden = false;
    const size = await demoMovies;
    if (titleIn.value.trim() !== q) return;
    $("spin").hidden = true;
    found.remote = searchCatalog(q).filter((r) => !state.movies.some((m) => sameMovie(m, r)));
    drawResults(found.remote.length || found.local.length ? "" : `The demo knows ${size.toLocaleString("en")} well-known movies, and this isn't one of them.`);
    return;
  }
  const ctl = (searchCtl = new AbortController());
  $("spin").hidden = false;
  try {
    const res = await tmdb("/search/movie", { query: q, include_adult: "false", language: "en-US", page: "1" }, ctl.signal);
    if (ctl !== searchCtl) return;
    found.remote = (res.results || []).slice(0, 8).map((r) => fromResult({ ...r, media_type: "movie" }));
    drawResults(found.remote.length ? "" : "No matches. Check the spelling, or add it as typed.");
  } catch (e) {
    if (e.name === "AbortError" || ctl !== searchCtl) return;
    drawResults(e.status === 401 ? "The TMDB key isn't working. Check config.js." : "Couldn't search. Check your internet connection.");
  } finally {
    if (ctl === searchCtl) { $("spin").hidden = true; searchCtl = null; }
  }
}
titleIn.addEventListener("input", () => {
  const q = titleIn.value.trim();
  stopSearch();
  const ql = q.toLowerCase();
  found.local = q.length >= 2 ? state.movies.filter((m) => m.title.toLowerCase().includes(ql)).slice(0, 3) : [];
  found.remote = q.length >= 2 ? [] : suggestions();
  drawResults("");
  if (q.length >= 2) searchTimer = setTimeout(() => search(q), 250);
});
function choose(opt) {
  const src = opt.dataset.src, i = +opt.dataset.i;
  if (src === "l") { const m = found.local[i]; dlg.close(); openView(m); return; }
  const chosen = src === "r" ? found.remote[i] : { title: titleIn.value.trim(), year: "", plot: "", kind: "movie", imdb: null, poster: "", backdrop: "" };
  if (addMode === "watch") { addToWatch(chosen); return; }
  pick(chosen);
}
list.addEventListener("click", (e) => { const o = e.target.closest(".opt"); if (o) choose(o); });
titleIn.addEventListener("keydown", (e) => {
  const opts = options();
  if (e.key === "Enter") {
    e.preventDefault();
    if (active >= 0 && opts[active]) choose(opts[active]);
    else if (opts.length) choose(opts[0]);
    return;
  }
  if (!opts.length) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    active = (active + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length;
    opts.forEach((o, j) => o.setAttribute("aria-selected", String(j === active)));
    titleIn.setAttribute("aria-activedescendant", opts[active].id);
    opts[active].scrollIntoView({ block: "nearest" });
  }
});
dlg.addEventListener("close", () => { stopSearch(); if (detailCtl) detailCtl.abort(); });

// ---------- the list itself ----------
let store = null;
const syncLater = () => toast("Couldn't sync that yet. It will retry.");
openStore().then((opened) => {
  store = opened;
  const demo = store.kind === "browser" && !hasTmdb;
  $("demoNote").hidden = !demo;
  store.movies.watch((rows) => {
    state.movies = rows.map(readMovie);
    state.loaded = true;
    $("notice").hidden = true;
    computeForYou();
    render();
    if (!demo) fetchWikiquoteLines(state.movies);
  }, () => warn("Can't reach the database right now. Showing what was saved on this computer."));
  store.watchlist.watch((rows) => {
    state.watch = rows.map(readMovie).sort((x, y) => y.addedAt - x.addedAt);
    renderUpNext();
    renderSections();
    if (hasTmdb) renderForYou(); else computeForYou();
  }, () => {});
}).catch(() => warn("Couldn't open the list. Check the Firebase settings in config.js and your internet connection."));
function warn(msg) {
  state.loaded = true;
  $("notice").hidden = false; $("notice").classList.add("warn");
  $("notice").textContent = msg;
  render();
}
$("demoReset").addEventListener("click", () => { memory.clear(); location.reload(); });
$("demoFill").addEventListener("click", () => { memory.set("movies", sampleMovies()); memory.set("watchlist", sampleWatchlist()); location.reload(); });
render();

// ---------- up next ----------
const inWatch = (m) => state.watch.some((w) => sameMovie(w, m));
const ICON = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
};
function renderUpNext() {
  const n = state.watch.length;
  $("unCount").textContent = n ? `${n} movie${n > 1 ? "s" : ""} to watch` : "";
  $("unRow").innerHTML = `<button class="un-add" type="button" data-act="add">${ICON.plus}<span>Add to watch</span></button>` +
    state.watch.map((w) => `
      <div class="un-card" data-id="${esc(w.id)}">
        <div class="un-poster">${tileHtml(w.title)}${posterImg(w, "w342", 'loading="lazy"')}
          <div class="un-actions">
            <button type="button" class="play" data-act="where" title="Where to watch" aria-label="Where to watch ${esc(w.title)}">${ICON.play}<span>Watch</span></button>
            <button type="button" class="rate" data-act="rate" title="Watched it? Rate it" aria-label="Rate ${esc(w.title)}">${ICON.star}</button>
            <button type="button" data-act="remove" title="Remove from Up next" aria-label="Remove ${esc(w.title)} from Up next">${ICON.x}</button>
          </div>
        </div>
        <div class="un-title">${esc(w.title)}</div><div class="un-year num">${esc(w.year)}</div>
      </div>`).join("");
  requestAnimationFrame(() => updateUnRow());
}
$("unRow").addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  if (b.dataset.act === "add") { openDialog(null, "watch"); return; }
  const w = state.watch.find((x) => x.id === b.closest(".un-card")?.dataset.id); if (!w) return;
  if (b.dataset.act === "where") whereToWatch(w);
  else if (b.dataset.act === "remove") {
    store.watchlist.remove(w.id).catch(syncLater);
    toast(`Removed ${w.title} from Up next`);
  } else if (b.dataset.act === "rate") {
    openDialog(null, "rate");
    fromWatchId = w.id;
    pick({ ...w });
  }
});
function addToWatch(r) {
  if (!store) return;
  if (inWatch(r)) { toast(`${r.title} is already in Up next`); return; }
  if (state.movies.some((m) => sameMovie(m, r))) { toast(`You've already rated ${r.title}`); return; }
  const id = "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const body = {
    title: r.title, year: r.year || "", kind: "movie", plot: r.plot || "",
    poster: safeImg(r.poster) || null, backdrop: safeImg(r.backdrop) || null, logo: safeImg(r.logo) || null,
    imdb: r.imdb || null, tmdbId: r.tmdbId || null, tmdbType: r.tmdbType || null, addedAt: Date.now(),
  };
  store.watchlist.save(id, body).catch(syncLater);
  dlg.close();
  toast(`Added ${r.title} to Up next`);
  // fill in the IMDb link, title logo and best banner in the background
  if (r.tmdbId && hasTmdb) details(r.tmdbType || "movie", r.tmdbId).then((x) => store.watchlist.save(id, {
    imdb: x.imdb || null, plot: x.plot || body.plot, poster: x.poster || body.poster, backdrop: x.backdrop || body.backdrop, logo: x.logo || null,
  }, true)).catch(() => {});
}

renderUpNext(); // draw the row (with its + tile) right away, before the watchlist loads

const updateUnRow = setupRow($("unRow")), updateFyRow = setupRow($("fyRow"));

// ---------- for you: famous, well-rated movies like the ones you both loved ----------
// TMDB's recommendations for each movie you both rated 8 or higher, keeping only famous, well-liked
// films (7.3+ from 3,000+ votes); movies you've rated, queued or dismissed are left out.
// Until there is one you both loved, it's simply the most famous good movies.
const rateThis = (m) => { openDialog(null, "rate"); pick(m); };
const showSpot = setupSpot({ rate: rateThis, queue: addToWatch, onColours: (p) => { if (!state.movies.length) setAmbient(p); } });
const FY_MIN_VOTE = 7.3, FY_MIN_COUNT = 3000;
let fyList = [], fyKey = "", fyBusy = false, fyShown = null;
const fyDismissed = new Set(memory.get("dismissed", []));
demoMovies?.then(() => { if (state.loaded) computeForYou(); });
async function computeForYou() {
  if (!hasTmdb) { fyList = recommend(state.movies, state.watch); renderForYou(); return; }
  if (fyBusy) return;
  const seeds = state.movies.filter((m) => both(m) && m.tmdbType === "movie" && m.tmdbId && avgOf(m) >= 8)
    .sort((a, b) => avgOf(b) - avgOf(a)).slice(0, 20);
  const key = seeds.map((s) => s.tmdbId).join(",");
  if (!seeds.length) {
    if (fyList.length) return;
    try {
      const famous = await tmdb("/discover/movie", { sort_by: "vote_count.desc", "vote_average.gte": "7.8", include_adult: "false", language: "en-US", page: "1" });
      fyList = (famous.results || []).map((r) => ({ ...fromResult({ ...r, media_type: "movie" }), voteAvg: r.vote_average }));
      renderForYou(); render();
    } catch {}
    return;
  }
  if (key === fyKey) return;
  // reuse today's results if nothing on the list has changed
  const saved = memory.get("picks", null);
  if (saved && saved.key === key && Date.now() - saved.at < 24 * 3600 * 1000) { fyKey = key; fyList = saved.list; renderForYou(); return; }
  fyBusy = true;
  const pool = new Map(), year = new Date().getFullYear();
  for (const s of seeds) {
    try {
      const rec = await tmdb(`/movie/${s.tmdbId}/recommendations`, { language: "en-US", page: "1" });
      for (const r of rec.results || []) {
        const y = parseInt(String(r.release_date || "").slice(0, 4), 10);
        if (r.adult || r.vote_count < FY_MIN_COUNT || r.vote_average < FY_MIN_VOTE || !(y <= year)) continue;
        const e = pool.get(r.id) || { ...fromResult({ ...r, media_type: "movie" }), voteAvg: r.vote_average, score: 0, because: s.title, bestSeed: 0 };
        const weight = 2 + avgOf(s) - 8;                 // the more you loved the seed, the more it counts
        e.score += weight;
        if (weight > e.bestSeed) { e.bestSeed = weight; e.because = s.title; }
        pool.set(r.id, e);
      }
    } catch {}
  }
  // how strongly your favourites point to it, plus how well-loved it is overall
  const rank = (s) => s.score + (s.voteAvg - FY_MIN_VOTE) * 2;
  fyList = [...pool.values()].sort((a, b) => rank(b) - rank(a)).slice(0, 60);
  fyKey = key; fyBusy = false;
  memory.set("picks", { key, at: Date.now(), list: fyList });
  renderForYou();
}
function forYouVisible() {
  return fyList.filter((s) => !fyDismissed.has(s.tmdbId) && !state.movies.some((m) => sameMovie(m, s)) && !inWatch(s)).slice(0, 30);
}
function renderForYou() {
  const list = forYouVisible();
  const key = list.map((s) => `${s.tmdbId} ${s.because || ""}`).join("|");
  if (key === fyShown) return; // nothing new, so the posters stay as they are
  fyShown = key;
  const start = !list.some((s) => s.because);
  $("foryou").hidden = !list.length;
  $("fyHead").textContent = start ? "Recommended" : "For you";
  $("fySub").textContent = start ? "Well-known movies to start with" : "Movies like the ones you both loved";
  showSpot(list);
  $("fyRow").innerHTML = list.map((s) => `
    <div class="un-card" data-tmdb="${Number(s.tmdbId)}">
      <div class="un-poster">${tileHtml(s.title)}${posterImg(s, "w342", 'loading="lazy"')}
        ${s.voteAvg ? `<span class="fy-rate num">★ ${Number(s.voteAvg).toFixed(1)}</span>` : ""}
        <div class="un-actions">
          <button type="button" class="play" data-act="rate" title="Seen it? Rate it" aria-label="Rate ${esc(s.title)}">${ICON.star}<span>Rate</span></button>
          <button type="button" data-act="queue" title="Add to Up next" aria-label="Add ${esc(s.title)} to Up next">${ICON.plus}</button>
          <button type="button" data-act="hide" title="Not interested" aria-label="Hide ${esc(s.title)}">${ICON.x}</button>
        </div>
      </div>
      <div class="un-title">${esc(s.title)}</div>
      <div class="fy-why">${[esc(s.year || ""), s.because ? `Because you loved ${esc(s.because)}` : ""].filter(Boolean).join(" · ")}</div>
    </div>`).join("");
  requestAnimationFrame(() => updateFyRow());
}
$("fyRow").addEventListener("click", (e) => {
  const s = fyList.find((x) => x.tmdbId === Number(e.target.closest(".un-card")?.dataset.tmdb)); if (!s) return;
  const act = e.target.closest("[data-act]")?.dataset.act || (e.target.closest(".un-poster") ? "rate" : "");
  if (act === "rate") { rateThis(s); return; }
  if (act === "queue") addToWatch(s);
  else if (act === "hide") {
    fyDismissed.add(s.tmdbId);
    memory.set("dismissed", [...fyDismissed]);
    toast(`Won't suggest ${s.title} again`);
  }
  renderForYou();
});

// ---------- save and delete ----------
$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!store || !draft) return;
  const prev = editing ? state.movies.find((m) => m.id === editing) : null;
  const id = editing || ("m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
  const body = {
    title: draft.title, year: draft.year || "", kind: draft.kind || "movie", plot: draft.plot || "",
    a: scores.A == null ? null : Math.round(scores.A * 10) / 10,
    b: scores.B == null ? null : Math.round(scores.B * 10) / 10,
    poster: safeImg(draft.poster) || null, backdrop: safeImg(draft.backdrop) || null, logo: safeImg(draft.logo) || null,
    imdb: draft.imdb || null, tmdbId: draft.tmdbId || null, tmdbType: draft.tmdbType || null,
    addedAt: prev ? prev.addedAt : Date.now(),
  };
  $("save").disabled = true;
  try {
    store.movies.save(id, body).catch(syncLater);
    // once it's rated, a movie leaves "Up next"
    if (!prev) state.watch.filter((w) => w.id === fromWatchId || sameMovie(w, body))
      .forEach((w) => store.watchlist.remove(w.id).catch(() => {}));
    dlg.close();
    toast(prev ? "Saved" : `Added ${body.title}`);
    if (prev) openView({ id, ...body });
  } finally { $("save").disabled = false; }
});
$("del").addEventListener("click", () => { $("del").hidden = true; $("delConfirm").hidden = false; });
$("delNo").addEventListener("click", () => { $("del").hidden = false; $("delConfirm").hidden = true; });
$("delYes").addEventListener("click", () => {
  if (!editing || !store) return;
  const t = (state.movies.find((m) => m.id === editing) || {}).title || "Movie";
  store.movies.remove(editing).catch(syncLater);
  dlg.close();
  toast(`Deleted ${t}`);
});

setupGame(() => state.movies);
if (!haveNames) welcome(firstMovies()).then(() => { putNames(); render(); });
startFloatingQuotes(() => state.movies);
