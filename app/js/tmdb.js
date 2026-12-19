// Movie info and images from TMDB. Without a key in config.js the app uses its sample movies instead (catalog.js).
import { CFG, esc } from "./util.js";

const API = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p/";
const LANG = CFG.language || "en"; // language of the title logos and banners
const key = String(CFG.tmdbKey || "").trim();
export const hasTmdb = !!key;

export async function tmdb(path, params = {}, signal) {
  const url = new URL(API + path);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const headers = { accept: "application/json" };
  if (key.length > 60) headers.Authorization = "Bearer " + key; // v4 read access token
  else url.searchParams.set("api_key", key);                     // v3 api key
  const res = await fetch(url, { headers, signal });
  if (!res.ok) throw Object.assign(new Error("TMDB " + res.status), { status: res.status });
  return res.json();
}

// ---------- images: only ever from TMDB ----------
export const img = (path, size) => (path ? IMG + size + path : "");
export const safeImg = (u) => (typeof u === "string" && /^https:\/\/image\.tmdb\.org\/t\/p\/[a-z0-9]+\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/.test(u) ? u : "");
export const sized = (u, size) => safeImg(u).replace(/\/t\/p\/[a-z0-9]+\//, `/t/p/${size}/`);
export const posterImg = (m, size, extra = "") => { const u = sized(m.poster, size); return u ? `<img src="${esc(u)}" alt="" ${extra}>` : ""; };
// images we read pixels from need their own copy: one already cached without CORS headers would be refused
export const corsUrl = (u) => u + (u.includes("?") ? "&" : "?") + "cors=1";

// ---------- search results and details, in the shape the app uses ----------
export function fromResult(r) {
  const type = r.media_type === "tv" || (r.first_air_date !== undefined && r.title === undefined) ? "tv" : "movie";
  return {
    tmdbId: r.id, tmdbType: type, kind: type === "tv" ? "series" : "movie",
    title: r.title || r.name || "", year: String(r.release_date || r.first_air_date || "").slice(0, 4),
    plot: r.overview || "", poster: img(r.poster_path, "w500"), backdrop: img(r.backdrop_path, "w1280"),
  };
}

export async function details(type, id) {
  const d = await tmdb(`/${type}/${id}`, { append_to_response: "external_ids,images", include_image_language: `${LANG},null` });
  const best = (list) => list.slice().sort((a, b) => b.vote_average - a.vote_average || b.vote_count - a.vote_count)[0];
  // banner: a clean scene without text if there is one, else the default backdrop
  const scene = best((d.images?.backdrops || []).filter((b) => b.iso_639_1 === null && b.width >= 1280));
  const logo = best((d.images?.logos || []).filter((l) => l.iso_639_1 === LANG && /\.png$/.test(l.file_path)));
  return {
    imdb: d.imdb_id || d.external_ids?.imdb_id || null,
    plot: d.overview || "",
    backdrop: img(scene?.file_path || d.backdrop_path, "w1280"),
    poster: img(d.poster_path, "w500"),
    logo: logo ? img(logo.file_path, "w500") : "",
  };
}
