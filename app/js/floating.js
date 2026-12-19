// Floating quotes: small tilted cards in the empty columns beside the page, one at a time, left and then right. When the
// window is too narrow for that, they use any empty spot. Each one fades in, drifts a little and fades away.
import { $ } from "./util.js";
import { linesOf, pickLine } from "./lines.js";

let getMovies = () => [];
export function startFloatingQuotes(movies) {
  getMovies = movies;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  setTimeout(spawnQuote, 2500);
  setInterval(spawnQuote, 3500);
}

const QUOTE_OBSTACLES = ".spot, .top h1, .top .tag, #addTop, #gameTop, .recent .eyebrow, .marquee, .stat, .chal-top > *, .task, .search, .seg, .chip, .count, .card, .empty:not([hidden]), .credit, .notice:not([hidden]), .fab, .un-row, .upnext .chal-top > *";
let recentQuoteIds = [], lastQuoteSide = "r";
function findFreeSpot(w, h, xMin, xMax) {
  const sx = window.scrollX, sy = window.scrollY, pad = 18; // pad also covers the tilt
  const blocks = [...document.querySelectorAll(QUOTE_OBSTACLES)].map((el) => el.getBoundingClientRect())
    .filter((r) => r.width && r.height && r.bottom > 0 && r.top < innerHeight)
    .map((r) => ({ l: r.left - pad, r: r.right + pad, t: r.top - pad, b: r.bottom + pad }));
  const others = [...document.querySelectorAll(".fq:not(.measure)")].map((el) => el.getBoundingClientRect())
    .map((r) => ({ l: r.left - 30, r: r.right + 30, t: r.top - 30, b: r.bottom + 30 }));
  const all = blocks.concat(others);
  const free = (x, y) => all.every((o) => x + w < o.l || x > o.r || y + h < o.t || y > o.b);
  const spots = [];
  for (let y = 24; y + h < innerHeight - 24; y += 16)
    for (let x = xMin; x + w <= xMax; x += 12)
      if (free(x, y)) spots.push([x, y]);
  if (!spots.length) return null;
  const [x, y] = spots[Math.floor(Math.random() * spots.length)];
  return [x + sx, y + sy];
}
function makeQuoteCard(m, maxW) {
  const el = document.createElement("div");
  el.className = "fq measure";
  el.innerHTML = "<q></q><span></span>";
  const text = pickLine(m);
  el.querySelector("q").textContent = text;
  el.style.setProperty("--fs", text.length <= 25 ? "24px" : text.length <= 55 ? "20px" : "18px");
  el.style.maxWidth = maxW + "px";
  el.querySelector("span").textContent = `${m.title}${m.year ? " · " + m.year : ""}`;
  return el;
}
function spawnQuote() {
  const layer = $("qlayer");
  if (document.hidden || document.body.classList.contains("bg-paused") || document.querySelector("dialog[open]")) return;
  const showing = [...layer.querySelectorAll(".fq:not(.measure)")];
  if (showing.length) return; // one quote at a time: the next comes out after this one fades
  // the empty columns beside the page
  const wrap = document.querySelector(".wrap").getBoundingClientRect(), edge = 16, gap = 24;
  const sides = [
    { side: "l", xMin: edge, xMax: wrap.left - gap },
    { side: "r", xMin: wrap.right + gap, xMax: document.documentElement.clientWidth - edge },
  ].filter((s) => s.xMax - s.xMin >= 190 && !showing.some((q) => q.dataset.side === s.side));
  let region;
  // alternate sides: left, then right, then left...
  if (sides.length) region = sides.find((s) => s.side !== lastQuoteSide) || sides[0];
  else if (!showing.length) region = { side: "any", xMin: 10, xMax: document.documentElement.clientWidth - 10 };
  else return;
  const maxW = Math.max(180, Math.min(280, region.xMax - region.xMin));
  const pool = getMovies().filter((m) => linesOf(m).length && !recentQuoteIds.includes(m.id) && !showing.some((q) => q.dataset.id === m.id))
    .sort(() => Math.random() - 0.5);
  if (!pool.length) { recentQuoteIds = []; return; }
  // try a few quotes: a short one may fit a gap that a long one doesn't
  for (const m of pool.slice(0, 8)) {
    const el = makeQuoteCard(m, maxW);
    layer.appendChild(el);
    // leave room for the drift: it moves up to 16px sideways and 40px up while it's on screen
    const spot = findFreeSpot(el.offsetWidth + 32, el.offsetHeight + 44, region.xMin, region.xMax);
    if (!spot) { el.remove(); continue; }
    recentQuoteIds = [m.id, ...recentQuoteIds].slice(0, 8);
    el.dataset.side = region.side;
    el.dataset.id = m.id;
    lastQuoteSide = region.side;
    el.style.left = spot[0] + 16 + "px";
    el.style.top = spot[1] + 34 + "px";
    const tilt = Math.random() * 10 - 5;                                  // a slight angle, either way
    el.style.setProperty("--tilt", tilt.toFixed(1) + "deg");
    el.style.setProperty("--tilt2", (tilt + (Math.random() * 4 - 2)).toFixed(1) + "deg"); // turns a little as it drifts
    el.style.setProperty("--dx", Math.round(Math.random() * 32 - 16) + "px");
    el.classList.remove("measure");
    el.addEventListener("animationend", () => el.remove());
    return;
  }
}
