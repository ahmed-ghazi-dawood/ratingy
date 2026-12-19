// The big picture at the top: a few recommended movies, one after another.
import { $, esc } from "./util.js";
import { sized, posterImg } from "./tmdb.js";
import { paletteOf } from "./colours.js";

const HOW_MANY = 5;

export function setupSpot({ rate, queue, onColours }) {
  const box = $("spot"), pics = $("spotPics"), text = $("spotText"), nav = $("spotNav");
  let items = [], now = null, swap = 0;
  const same = (a, b) => a && b && a.tmdbId === b.tmdbId;

  function write(m) {
    $("spotTitle").textContent = m.title;
    $("spotMeta").textContent = [m.year, m.because ? `Because you loved ${m.because}` : ""].filter(Boolean).join(" · ");
    $("spotPlot").textContent = m.plot || "";
    text.classList.remove("out");
  }
  function open(m) {
    const first = !now;
    now = m;
    // the new picture fades in over the old one
    pics.style.backgroundImage = `url("${sized(m.backdrop, "w300")}")`; // small and soft, so it's there right away
    const img = new Image();
    img.alt = ""; img.dataset.own = "1";
    pics.appendChild(img);
    // if the internet drops for a moment, try again while this movie is still showing
    const load = (left) => {
      img.removeAttribute("src"); img.src = sized(m.backdrop, "w1280");
      return img.decode().catch(() => (left && now === m ? new Promise((r) => setTimeout(r, 1500)).then(() => load(left - 1)) : null));
    };
    const show = () => {
      requestAnimationFrame(() => img.classList.add("on"));
      setTimeout(() => { while (pics.firstElementChild && pics.firstElementChild !== img && img.isConnected) pics.firstElementChild.remove(); }, 1400);
    };
    load(4).then(show).then(() => { const n = after(m); if (n) new Image().src = sized(n.backdrop, "w1280"); }); // have the next one ready
    clearTimeout(swap);
    if (first) write(m); else { text.classList.add("out"); swap = setTimeout(() => write(m), 280); }
    nav.querySelectorAll("button").forEach((b) => {
      const on = Number(b.dataset.tmdb) === m.tmdbId;
      b.setAttribute("aria-pressed", String(on));
      b.classList.remove("on");
      if (on) { void b.offsetWidth; b.classList.add("on"); } // starts its time line from zero
    });
    paletteOf(m).then((p) => { if (now === m) { box.style.setProperty("--c", p[0]); onColours(p); } });
  }
  const after = (m) => (items.length > 1 ? items[(items.findIndex((x) => same(x, m)) + 1) % items.length] : null);

  nav.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) open(items.find((x) => x.tmdbId === Number(b.dataset.tmdb))); });
  nav.addEventListener("animationend", (e) => { const n = after(now); if (e.animationName === "stay" && n) open(n); });
  $("spotRate").addEventListener("click", () => now && rate(now));
  $("spotQueue").addEventListener("click", () => now && queue(now));

  // call it with the recommendations whenever they change; the picture only changes if its movie is gone
  return (list) => {
    const before = items.map((x) => x.tmdbId).join();
    items = list.filter((m) => m.backdrop).slice(0, HOW_MANY);
    box.hidden = !items.length;
    if (!items.length) { now = null; return; }
    if (items.map((x) => x.tmdbId).join() === before) return;
    nav.innerHTML = items.map((m) => `<button type="button" data-tmdb="${Number(m.tmdbId)}" aria-pressed="false" aria-label="${esc(m.title)}">${posterImg(m, "w154")}<i></i></button>`).join("");
    open(items.find((x) => same(x, now)) || items[0]);
  };
}
