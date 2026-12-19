// A movie and what its two scores say. "a" is the first person's score, "b" the second's; null means not rated yet.
import { NAMES, fmt, onWhom } from "./util.js";
import { safeImg } from "./tmdb.js";

const AGREED = 0.3; // this close counts as the same opinion

export const both = (m) => m.a != null && m.b != null;
export const avgOf = (m) => { const v = [m.a, m.b].filter((x) => x != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
export const gapOf = (m) => (both(m) ? Math.round((m.a - m.b) * 10) / 10 : null);
export const disagree = (m) => both(m) && Math.abs(gapOf(m)) > AGREED;

export function verdictOf(m) {
  if (m.a == null && m.b == null) return ["missing", "No scores yet"];
  if (m.a == null) return ["missing", `Waiting on ${onWhom(NAMES.a)}`];
  if (m.b == null) return ["missing", `Waiting on ${onWhom(NAMES.b)}`];
  if (!disagree(m)) return ["agree", "Agreed"];
  return gapOf(m) > 0 ? ["a", `${NAMES.a} liked it more`] : ["b", `${NAMES.b} liked it more`];
}

// the one-line label on a movie card: "Agreed", "You +0.8", "Waiting on Alex"
export function shortVerdict(m) {
  const [who, text] = verdictOf(m);
  return who === "a" || who === "b" ? `${NAMES[who]} +${fmt(Math.abs(gapOf(m)))}` : text;
}

export const sameMovie = (x, y) => (x.tmdbId && y.tmdbId && Number(x.tmdbId) === Number(y.tmdbId)) || (x.imdb && y.imdb && x.imdb === y.imdb);

export const imdbUrl = (m) => (m.imdb ? `https://www.imdb.com/title/${m.imdb}/` : `https://www.imdb.com/find/?q=${encodeURIComponent(m.title + (m.year ? " " + m.year : ""))}`);
export const watchUrl = (m) => (m.tmdbId
  ? `https://www.themoviedb.org/${m.tmdbType === "tv" ? "tv" : "movie"}/${Number(m.tmdbId)}/watch`
  : `https://www.themoviedb.org/search?query=${encodeURIComponent(m.title)}`);

// one clean shape, whatever the database sent back
const score = (v) => (typeof v === "number" && isFinite(v) ? Math.min(10, Math.max(0, v)) : null);
export function readMovie(x) {
  return {
    id: x.id, title: String(x.title || "Untitled"), year: x.year ? String(x.year) : "",
    kind: x.kind === "series" ? "series" : "movie", plot: typeof x.plot === "string" ? x.plot : "",
    a: score(x.a), b: score(x.b), poster: safeImg(x.poster), backdrop: safeImg(x.backdrop), logo: safeImg(x.logo),
    imdb: /^tt\d{5,10}$/.test(x.imdb || "") ? x.imdb : null,
    tmdbId: Number(x.tmdbId) || null, tmdbType: x.tmdbType === "tv" ? "tv" : "movie", addedAt: Number(x.addedAt) || 0,
  };
}
