// The share card: a movie-night receipt with both scores, drawn on a canvas at 1080 x 1920.
import { NAMES, fmt } from "./util.js";
import { sized, corsUrl } from "./tmdb.js";
import { avgOf, gapOf, verdictOf } from "./movie.js";
import { paletteOf } from "./colours.js";

function loadImg(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = corsUrl(src);
  });
}
function coverDraw(g, im, x, y, w, h) {
  const s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  g.restore();
}
function hashBits(str, n) {
  let h = 2166136261;
  const out = [];
  for (let i = 0; i < n; i++) { h ^= str.charCodeAt(i % str.length) + i; h = Math.imul(h, 16777619) >>> 0; out.push(h); }
  return out;
}
// number / total: this movie's place in the list, oldest first
export async function drawReceipt(m, number, total) {
  const W = 1080, H = 1920, PAPER = "#F6F2E9", INK = "#17171C", FAINT = "#8A867D";
  const MONO = '"JetBrains Mono", Consolas, monospace', DISPLAY = '"Big Shoulders Display", Impact, sans-serif';
  await Promise.all([`800 40px ${MONO}`, `400 40px ${MONO}`, `700 40px ${MONO}`, `800 40px ${DISPLAY}`].map((f) => document.fonts.load(f).catch(() => {})));
  const [poster, banner, pal] = await Promise.all([
    loadImg(sized(m.poster, "w500")),
    loadImg(sized(m.backdrop, "w1280")),
    paletteOf(m),
  ]);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");

  // backdrop: the movie's banner, darkened, with a glow in its own colour
  g.fillStyle = "#0b0c10"; g.fillRect(0, 0, W, H);
  if (banner) { g.filter = "blur(18px) saturate(1.2)"; coverDraw(g, banner, -60, -60, W + 120, H + 120); g.filter = "none"; }
  g.fillStyle = "rgba(8,9,12,.62)"; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, H * 0.35, 50, W / 2, H * 0.35, 900);
  glow.addColorStop(0, pal[0].replace("hsl(", "hsla(").replace(")", " / .45)")); glow.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = glow; g.fillRect(0, 0, W, H);

  // the paper, with torn zig-zag edges top and bottom
  const px = 100, pw = W - 200, top = 120, bottom = H - 120, tooth = 22, depth = 14;
  g.save();
  g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 50; g.shadowOffsetY = 18;
  g.beginPath();
  g.moveTo(px, top + depth);
  for (let x = px; x < px + pw; x += tooth) { g.lineTo(x + tooth / 2, top); g.lineTo(Math.min(x + tooth, px + pw), top + depth); }
  g.lineTo(px + pw, bottom - depth);
  for (let x = px + pw; x > px; x -= tooth) { g.lineTo(x - tooth / 2, bottom); g.lineTo(Math.max(x - tooth, px), bottom - depth); }
  g.closePath();
  g.fillStyle = PAPER; g.fill();
  g.restore();

  const L = px + 64, R = px + pw - 64, CX = W / 2;
  const text = (s, x, y, font, color = INK, align = "left", spacing = "0px") => { g.font = font; g.fillStyle = color; g.textAlign = align; g.letterSpacing = spacing; g.fillText(s, x, y); g.letterSpacing = "0px"; };
  const dashed = (y, pattern = [14, 10]) => { g.save(); g.strokeStyle = "#B9B3A6"; g.lineWidth = 3; g.setLineDash(pattern); g.beginPath(); g.moveTo(L, y); g.lineTo(R, y); g.stroke(); g.restore(); };
  const row = (label, value, y, font, colorL = INK, colorV = INK) => {
    g.font = font; g.letterSpacing = "0px";
    const lw = g.measureText(label).width, vw = g.measureText(value).width;
    text(label, L, y, font, colorL);
    text(value, R, y, font, colorV, "right");
    g.font = font; g.fillStyle = "#C4BEB1"; g.textAlign = "left";
    const dot = g.measureText(".").width;
    let dots = ""; while (g.measureText(dots + ".").width < R - L - lw - vw - 28) dots += ".";
    g.fillText(dots, L + lw + 14, y);
  };

  let y = top + 110;
  text("RATINGY", CX, y, `800 96px ${DISPLAY}`, INK, "center", "4px");
  y += 52;
  text("MOVIE NIGHT RECEIPT", CX, y, `700 26px ${MONO}`, FAINT, "center", "8px");
  y += 40; dashed(y);

  // the day the receipt is printed (older movies have no real watch date)
  const dateStr = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
  y += 52; row("DATE", dateStr, y, `400 28px ${MONO}`, FAINT);
  y += 44; row("GUESTS", `${NAMES.a} & ${NAMES.b}`.toUpperCase(), y, `400 28px ${MONO}`, FAINT);
  y += 44; row("MOVIE NO.", `${number || "–"} OF ${total}`, y, `400 28px ${MONO}`, FAINT);
  y += 34; dashed(y);

  // poster
  const pW = 320, pH = 480, pX = CX - pW / 2, pY = y + 36;
  g.fillStyle = "#E3DED2"; g.fillRect(pX - 8, pY - 8, pW + 16, pH + 16);
  if (poster) coverDraw(g, poster, pX, pY, pW, pH);
  else { g.fillStyle = "#2A2D38"; g.fillRect(pX, pY, pW, pH); text(m.title.slice(0, 14).toUpperCase(), CX, pY + pH / 2, `800 48px ${DISPLAY}`, "#fff", "center"); }
  y = pY + pH + 70;

  // title (up to two lines) and year
  g.font = `800 40px ${MONO}`;
  const words = m.title.toUpperCase().split(/\s+/), lines = [];
  let line = "";
  for (const w of words) { const t = line ? line + " " + w : w; if (g.measureText(t).width > R - L && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((ln, i) => text(i === 1 && lines.length > 2 ? ln + "…" : ln, CX, y + i * 48, `800 40px ${MONO}`, INK, "center"));
  y += (Math.min(lines.length, 2) - 1) * 48 + 42;
  text(m.year || "", CX, y, `400 26px ${MONO}`, FAINT, "center", "6px");
  y += 36; dashed(y);

  // the scores, receipt line items
  y += 58; row(NAMES.a.toUpperCase(), m.a == null ? "NOT RATED" : `${fmt(m.a)} / 10`, y, `700 34px ${MONO}`, "#B97A00");
  y += 54; row(NAMES.b.toUpperCase(), m.b == null ? "NOT RATED" : `${fmt(m.b)} / 10`, y, `700 34px ${MONO}`, "#0B827B");
  y += 34; dashed(y, [6, 6]);
  const avg = avgOf(m);
  y += 112;
  text("AVERAGE", L, y - 62, `700 30px ${MONO}`, INK);
  text(avg == null ? "–" : fmt(avg), R - 92, y, `800 120px ${DISPLAY}`, INK, "right");
  text("/10", R, y, `700 34px ${MONO}`, FAINT, "right");

  // verdict stamp
  const [vk] = verdictOf(m), gap = gapOf(m);
  const stamp = vk === "agree" ? "AGREED" : gap == null ? "WAITING" : `${(gap > 0 ? NAMES.a : NAMES.b).toUpperCase()} +${fmt(Math.abs(gap))}`;
  const stampColor = vk === "agree" ? "#2F7D3A" : vk === "missing" ? "#8A867D" : "#C2362F";
  g.save();
  g.translate(L + 150, y - 4); g.rotate(-0.08);
  g.font = `800 40px ${MONO}`; g.letterSpacing = "4px";
  const sw = g.measureText(stamp).width + 44;
  g.globalAlpha = 0.82; g.strokeStyle = stampColor; g.lineWidth = 5;
  g.strokeRect(-sw / 2, -36, sw, 64);
  g.fillStyle = stampColor; g.textAlign = "center"; g.fillText(stamp, 0, 12);
  g.restore(); g.letterSpacing = "0px";
  y += 64; dashed(y);

  // thank-you line, barcode, footer
  y += 56; text("THANK YOU FOR WATCHING TOGETHER", CX, y, `700 26px ${MONO}`, INK, "center", "2px");
  y += 38; text("SEE YOU AT THE NEXT MOVIE NIGHT", CX, y, `400 22px ${MONO}`, FAINT, "center", "2px");
  const code = m.imdb || `tmdb${m.tmdbId || m.id}`, bw = 520, bx = CX - bw / 2, by = y + 34, bh = Math.max(50, Math.min(96, bottom - 96 - by));
  const bits = hashBits(code, 64);
  let xx = bx;
  g.fillStyle = INK;
  for (let i = 0; xx < bx + bw; i++) {
    const v = bits[i % bits.length], w = 2 + (v % 4) * 2, gapW = 2 + ((v >> 3) % 3) * 2;
    if (xx + w > bx + bw) break;
    g.fillRect(xx, by, w, bh); xx += w + gapW;
  }
  text(code.toUpperCase(), CX, by + bh + 36, `400 22px ${MONO}`, INK, "center", "10px");

  return new Promise((resolve) => c.toBlob(resolve, "image/png"));
}
