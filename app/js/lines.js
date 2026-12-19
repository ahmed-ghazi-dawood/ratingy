// Real lines from the movies: the hand-picked ones in quotes.js plus, for every movie, lines from its Wikiquote page.
import { memory } from "./util.js";

const WIKIQUOTE = "https://en.wikiquote.org/w/api.php";
const SKIP_SECTION = /^(dialogue|taglines?|cast|external links|see also|about|quotes about|reception|trailers?|other|misc|notes?|references)/i;
// words that never show up on the screen (encoded, so this file stays clean too)
const CRUDE = new RegExp("\\b(" + atob("ZnVja3xzaGl0fGJpdGNofGN1bnR8ZGlja3xwdXNzeXxhc3Nob2xlfG5pZ2d8d2hvcmV8Y29ja3xiYXN0YXJkfG1vdGhlcmZ8c2x1dHxmYWd8cmV0YXJkfGdvZGRhbW4=") + ")", "i");
const wqKey = (m) => m.imdb || `tmdb${m.tmdbId || m.id}`;
const wqLines = new Map(Object.entries(memory.get("wikiquote", {})));
// every movie: hand-picked lines and its Wikiquote lines together, one picked at random each time
export function linesOf(m) {
  const all = [...((window.RATINGY_QUOTES || {})[m.imdb] || []), ...(wqLines.get(wqKey(m))?.lines || [])];
  const seen = new Set();
  return all
    .map((l) => ((l.match(/"/g) || []).length % 2 ? l.replace(/"/g, "") : l)) // drop a stray, unpaired quote mark
    .filter((l) => { const k = l.toLowerCase().replace(/[^a-z0-9]+/g, ""); return !seen.has(k) && seen.add(k); });
}

function wqClean(s) {
  return s
    .replace(/<ref[^>]*>.*?<\/ref>|<ref[^>]*\/>/g, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[https?:\/\/\S+\s([^\]]*)\]/g, "$1")
    .replace(/\[[^\]]*\]/g, "")          // stage directions like [angrily]
    .replace(/'{2,}/g, "")               // bold/italic markup
    .replace(/\s+/g, " ")
    .replace(/^[\s'"’:;,–-]+/, "")       // leftover punctuation at the start
    .trim();
}
async function wqGet(params) {
  const u = new URL(WIKIQUOTE);
  Object.entries({ ...params, format: "json", origin: "*" }).forEach(([k, v]) => u.searchParams.set(k, v));
  const res = await fetch(u);
  return JSON.parse(await res.text()); // a "too many requests" page isn't JSON: throws, and we try again later
}
async function wikiquoteLines(m) {
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const hits = (await wqGet({ action: "query", list: "search", srsearch: `${m.title} ${m.year || ""} film`, srlimit: "5" })).query?.search || [];
  const page = hits.find((h) => norm(h.title.replace(/\s*\(.*\)$/, "")) === norm(m.title))?.title;
  if (!page) return [];
  const w = (await wqGet({ action: "parse", page, prop: "wikitext", formatversion: "2" })).parse?.wikitext || "";
  if (m.year && !w.slice(0, 1500).includes(String(m.year))) return []; // a different film with the same name
  const lines = [];
  let skip = false;
  for (const raw of w.split("\n")) {
    const h = raw.match(/^==+\s*(.*?)\s*==+\s*$/);
    if (h) { skip = SKIP_SECTION.test(wqClean(h[1])); continue; }
    if (skip || !/^\*\s/.test(raw)) continue;              // a top-level bullet is one character's line
    const t = wqClean(raw.replace(/^\*\s*/, ""));
    const letters = t.replace(/[^A-Za-z]/g, "");
    if (t.length < 18 || t.length > 120 || CRUDE.test(t) || !/[.!?"”]$/.test(t)) continue;
    if (/(.)\1{3,}/i.test(t) || (letters.length > 8 && letters === letters.toUpperCase())) continue; // shouting
    if (!lines.includes(t)) lines.push(t);
  }
  return lines.slice(0, 30);
}
// call it whenever the list changes: each movie is looked up once (and again after a month), one request at a time
let busy = false, again = null;
export async function fetchWikiquoteLines(movies) {
  if (busy) { again = movies; return; }
  busy = true;
  const month = 30 * 24 * 3600 * 1000;
  for (const m of movies) {
    const k = wqKey(m), cached = wqLines.get(k);
    if (cached && Date.now() - cached.at < month) continue;
    try {
      wqLines.set(k, { lines: await wikiquoteLines(m), at: Date.now() });
      memory.set("wikiquote", Object.fromEntries(wqLines));
    } catch {} // offline or rate-limited: leave it for next time
    await new Promise((r) => setTimeout(r, 1500)); // be gentle with Wikiquote
  }
  busy = false;
  if (again) { const next = again; again = null; fetchWikiquoteLines(next); }
}

// a random line, never the same one twice in a row
const lastLine = new Map();
export function pickLine(m) {
  const lines = linesOf(m);
  if (lines.length < 2) return lines[0] || "";
  const choices = lines.filter((l) => l !== lastLine.get(m.id));
  const line = choices[Math.floor(Math.random() * choices.length)];
  lastLine.set(m.id, line);
  return line;
}
