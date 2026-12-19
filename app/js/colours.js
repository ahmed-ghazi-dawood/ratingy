// Colours taken from a poster (for the glow and the background) and the tone of a title logo.
import { tint, memory } from "./util.js";
import { sized, safeImg, corsUrl } from "./tmdb.js";

const paletteCache = new Map(Object.entries(memory.get("palettes", {})));
const savePalettes = () => memory.set("palettes", Object.fromEntries([...paletteCache].slice(-200)));
function fallbackPalette(title) { const h = tint(title); return [`hsl(${h} 70% 55%)`, `hsl(${(h + 40) % 360} 60% 45%)`, `hsl(${(h + 200) % 360} 50% 40%)`]; }
// three colours per movie, worked out once and then remembered
export function paletteOf(m) {
  const key = m.tmdbId ? `${m.tmdbType}-${m.tmdbId}` : "t:" + m.title;
  if (paletteCache.has(key)) return Promise.resolve(paletteCache.get(key));
  const url = sized(m.poster, "w154");
  if (!url) return Promise.resolve(fallbackPalette(m.title));
  return new Promise((resolve) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      try {
        const c = document.createElement("canvas"), W = 24, H = 36;
        c.width = W; c.height = H;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(im, 0, 0, W, H);
        const px = g.getImageData(0, 0, W, H).data, bins = Array.from({ length: 12 }, () => ({ w: 0, h: 0 }));
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i] / 255, gg = px[i + 1] / 255, b = px[i + 2] / 255;
          const max = Math.max(r, gg, b), min = Math.min(r, gg, b), l = (max + min) / 2, d = max - min;
          if (d < 0.08 || l < 0.12 || l > 0.9) continue;            // skip greys, near-black and near-white
          const s = d / (1 - Math.abs(2 * l - 1));
          let h = max === r ? ((gg - b) / d) % 6 : max === gg ? (b - r) / d + 2 : (r - gg) / d + 4;
          h = (h * 60 + 360) % 360;
          const bin = bins[Math.floor(h / 30)], w = s * s;
          bin.w += w; bin.h += h * w;
        }
        const top = bins.map((b) => ({ w: b.w, h: b.w ? b.h / b.w : 0 })).filter((b) => b.w > 0).sort((a, b) => b.w - a.w);
        const pal = top.length
          ? [0, 1, 2].map((i) => { const b = top[Math.min(i, top.length - 1)]; const h = Math.round(i < top.length ? b.h : (b.h + 40 * i) % 360); return `hsl(${h} ${i ? 60 : 78}% ${i ? 45 : 56}%)`; })
          : fallbackPalette(m.title);
        paletteCache.set(key, pal); savePalettes(); resolve(pal);
      } catch { resolve(fallbackPalette(m.title)); }
    };
    im.onerror = () => resolve(fallbackPalette(m.title));
    im.src = corsUrl(url);
  });
}
export function glowFor(el, m) {
  el.style.setProperty("--glow", fallbackPalette(m.title)[0]);
  paletteOf(m).then((p) => el.style.setProperty("--glow", p[0]));
}

// title logos: dark ones are turned white so they stay readable on a dark banner
const toneCache = new Map(Object.entries(memory.get("logoTones", {})));
export function logoIsDark(url) {
  if (toneCache.has(url)) return Promise.resolve(toneCache.get(url));
  return new Promise((resolve) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      let dark = false;
      try {
        const c = document.createElement("canvas"), W = 64, H = Math.max(8, Math.round(64 * im.height / im.width));
        c.width = W; c.height = H;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(im, 0, 0, W, H);
        const px = g.getImageData(0, 0, W, H).data;
        let sum = 0, n = 0;
        for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 128) { sum += (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255; n++; }
        dark = n > 0 && sum / n < 0.42;
      } catch {}
      toneCache.set(url, dark);
      memory.set("logoTones", Object.fromEntries([...toneCache].slice(-300)));
      resolve(dark);
    };
    im.onerror = () => resolve(false);
    im.src = corsUrl(url);
  });
}
export function setLogo(imgEl, m) {
  const url = safeImg(m.logo);
  imgEl.hidden = !url;
  imgEl.parentElement.classList.toggle("has-logo", !!url);
  imgEl.classList.remove("light");
  if (!url) { imgEl.removeAttribute("src"); return; }
  imgEl.src = url;
  imgEl.alt = m.title;
  logoIsDark(url).then((dark) => { if (imgEl.getAttribute("src") === url) imgEl.classList.toggle("light", dark); });
}
