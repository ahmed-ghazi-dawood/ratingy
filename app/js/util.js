// Small helpers shared by every part of the app.
export const CFG = window.APP_CONFIG || {};
export const $ = (id) => document.getElementById(id);

// what the app remembers in this browser
export const memory = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem("ratingy." + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("ratingy." + key, JSON.stringify(value)); } catch {} },
  clear() { try { Object.keys(localStorage).filter((k) => k.startsWith("ratingy.")).forEach((k) => localStorage.removeItem(k)); } catch {} },
};

// the two people: from config.js, or what was typed on the first visit (welcome.js)
const given = CFG.names || memory.get("names", null);
export const haveNames = !!given;
export const NAMES = { a: "You", b: "Alex", ...given };
export function setNames(a, b) { Object.assign(NAMES, { a, b }); memory.set("names", { a, b }); }
const isYou = (name) => /^you$/i.test(name);
export const whose = (name) => (isYou(name) ? "Your" : `${name}'s`); // "Your average", "Alex's average"
export const onWhom = (name) => (isYou(name) ? "you" : name);        // "Waiting on you"

export const fmt = (n) => (n == null ? "–" : (Math.round(n * 10) / 10).toFixed(1));
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const toast = (msg) => { const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1800); };

// a movie without a picture gets a coloured tile with its initials; the colour always comes out the same for the same title
export const tint = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initials = (t) => String(t).replace(/^(the|a|an)\s+/i, "").split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("");
export const tileHtml = (title) => `<div class="tile" style="background:linear-gradient(150deg,hsl(${tint(title)} 45% 38%),hsl(${(tint(title) + 50) % 360} 50% 18%))">${esc(initials(title))}</div>`;
export const gradCss = (title) => { const h = tint(title); return `linear-gradient(135deg, hsl(${h} 40% 26%), hsl(${(h + 60) % 360} 45% 10%))`; };

// a score's colour, deep rather than neon: red when low, through burnt orange and gold, to emerald when high
const SCORE_STOPS = [[0, [176, 44, 38]], [3, [192, 57, 43]], [5, [205, 92, 30]], [6.5, [196, 150, 32]], [8, [104, 150, 46]], [10, [26, 140, 78]]];
export function scoreColor(v) {
  const s = Math.min(10, Math.max(0, v));
  let i = SCORE_STOPS.findIndex(([at]) => at >= s);
  if (i <= 0) i = 1;
  const [a, ca] = SCORE_STOPS[i - 1], [b, cb] = SCORE_STOPS[i], t = b === a ? 0 : (s - a) / (b - a);
  return `rgb(${ca.map((c, j) => Math.round(c + (cb[j] - c) * t)).join(" ")})`;
}

export const shuffle = (list) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
