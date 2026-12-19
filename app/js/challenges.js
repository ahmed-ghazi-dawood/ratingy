// Challenges, worked out from the list itself, so they tick off on their own.
import { esc } from "./util.js";
import { both, gapOf, verdictOf } from "./movie.js";

export function challenges(ms) {
  const now = new Date(), yr = now.getFullYear();
  const years = ms.map((m) => parseInt(m.year, 10)).filter((y) => y > 1870);
  const bothRated = ms.filter(both);
  const agreed = ms.filter((m) => verdictOf(m)[0] === "agree").length;
  const thisMonth = ms.filter((m) => { const d = new Date(m.addedAt); return m.addedAt && d.getFullYear() === yr && d.getMonth() === now.getMonth(); }).length;
  const list = [
    ["🎬", "First ten", "Rate 10 movies together", ms.length, 10],
    ["🍿", "Movie night regulars", "Rate 25 movies together", ms.length, 25],
    ["🏆", "Fifty films", "Watch and rate 50 movies", ms.length, 50],
    ["💯", "Century club", "Watch and rate 100 movies", ms.length, 100],
    ["🌌", "Film legends", "Watch and rate 250 movies", ms.length, 250],
    ["🤝", "Same wavelength", "Agree on 10 movies (within 0.3)", agreed, 10],
    ["🫂", "Twin tastes", "Agree on 25 movies", agreed, 25],
    ["🔥", "Big fight", "Disagree by 3 points or more on one movie", bothRated.filter((m) => Math.abs(gapOf(m)) >= 3).length, 1],
    ["⭐", "Perfect 10", "Give a movie a full 10/10", ms.filter((m) => m.a === 10 || m.b === 10).length, 1],
    ["💎", "Masterpiece hunters", "Find 10 movies you both rate 8.5 or higher", bothRated.filter((m) => m.a >= 8.5 && m.b >= 8.5).length, 10],
    ["🕰️", "Time travellers", "Rate movies from 6 different decades", new Set(years.map((y) => Math.floor(y / 10))).size, 6],
    ["📼", "Old school", "Rate 10 movies released before 2000", years.filter((y) => y < 2000).length, 10],
    ["🎞️", "Golden oldies", "Rate 3 movies released before 1980", years.filter((y) => y < 1980).length, 3],
    ["🆕", "Fresh off the screen", `Rate 5 movies from ${yr - 1} or ${yr}`, years.filter((y) => y >= yr - 1).length, 5],
    ["🧩", "No one left behind", "Both of you score every movie on the list", bothRated.length, Math.max(ms.length, 1)],
    ["📅", "Movie month", "Rate 8 movies this month (starts over every month)", thisMonth, 8, "Monthly"],
  ];
  return list.map(([icon, title, desc, val, goal, tag], i) => ({ id: i, icon, title, desc, val: Math.min(val, goal), goal, tag, done: val >= goal && ms.length > 0 }));
}
export function taskHtml(c) {
  return `<div class="task ${c.done ? "done" : ""}">
    <div class="ic" aria-hidden="true">${c.done ? "✔️" : c.icon}</div>
    <b>${esc(c.title)}${c.tag ? ` <span class="tag2">· ${esc(c.tag)}</span>` : ""}</b>
    <p>${esc(c.desc)}</p>
    <div class="pr"><span class="tr"><i style="width:${(c.val / c.goal) * 100}%"></i></span><span class="num">${c.done ? "Done" : `${c.val} / ${c.goal}`}</span></div>
  </div>`;
}
