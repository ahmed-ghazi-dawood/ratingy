// The quote game: a real line from one of the movies on the list, four posters, one right answer.
import { $, esc, memory, shuffle, tileHtml, toast } from "./util.js";
import { posterImg } from "./tmdb.js";
import { linesOf } from "./lines.js";

let getMovies = () => [];
export const setupGame = (movies) => { getMovies = movies; };

const GAME_ROUNDS = 10;
const gameDlg = $("gameDlg");
let game = null;
// a line that names its own movie would give the answer away
function givesAway(line, m) {
  const l = line.toLowerCase();
  const words = m.title.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 3 && !["the", "with", "from", "this", "that"].includes(w));
  return l.includes(m.title.toLowerCase()) || words.some((w) => new RegExp(`\\b${w}\\b`).test(l));
}
function gameRounds() {
  const usable = getMovies().map((m) => ({ m, lines: linesOf(m).filter((l) => !givesAway(l, m)) })).filter((x) => x.lines.length);
  // spread the rounds over as many different movies as possible
  return shuffle(usable).slice(0, GAME_ROUNDS).map(({ m, lines }) => ({ m, line: lines[Math.floor(Math.random() * lines.length)] }));
}
export const canPlay = () => getMovies().length >= 4 && gameRounds().length >= 4;
function startGame() {
  const rounds = gameRounds();
  if (!canPlay()) { toast("Not enough movie lines for a game yet."); return; }
  game = { rounds, i: 0, score: 0 };
  $("gameEnd").hidden = true;
  $("gamePlay").hidden = false;
  showRound();
  if (!gameDlg.open) gameDlg.showModal();
}
function showRound() {
  const r = game.rounds[game.i];
  $("gameMeta").textContent = `Round ${game.i + 1} of ${game.rounds.length} · ${game.score} right`;
  $("gameQuote").textContent = r.line;
  const others = shuffle(getMovies().filter((m) => m.id !== r.m.id)).slice(0, 3);
  $("gameOpts").innerHTML = shuffle([r.m, ...others]).map((m) => `
    <button type="button" class="gopt" data-id="${esc(m.id)}">
      <span class="pt">${tileHtml(m.title)}${posterImg(m, "w154")}</span>
      <span><b>${esc(m.title)}</b><span class="num">${esc(m.year || "")}</span></span>
    </button>`).join("");
  $("gameResult").textContent = ""; $("gameResult").className = "game-result";
  $("gameNext").hidden = true;
  $("gameNext").textContent = game.i + 1 < game.rounds.length ? "Next" : "See score";
}
$("gameOpts").addEventListener("click", (e) => {
  const b = e.target.closest(".gopt"); if (!b || b.disabled || !game) return;
  const r = game.rounds[game.i], ok = b.dataset.id === r.m.id;
  if (ok) game.score++;
  $("gameOpts").querySelectorAll(".gopt").forEach((o) => {
    o.disabled = true;
    if (o.dataset.id === r.m.id) o.classList.add("right");
    else if (o === b) o.classList.add("wrong");
    else o.classList.add("dim");
  });
  $("gameResult").textContent = ok ? "Right!" : `It's ${r.m.title}`;
  $("gameResult").className = "game-result " + (ok ? "ok" : "no");
  $("gameMeta").textContent = `Round ${game.i + 1} of ${game.rounds.length} · ${game.score} right`;
  $("gameNext").hidden = false;
  $("gameNext").focus();
});
$("gameNext").addEventListener("click", () => {
  if (!game) return;
  game.i++;
  if (game.i < game.rounds.length) { showRound(); return; }
  // the end: score, a word about it, and the best so far
  const n = game.rounds.length, s = game.score;
  const best = Number(memory.get("gameBest", 0)) || 0;
  if (s > best) memory.set("gameBest", s);
  $("gamePlay").hidden = true;
  $("gameEnd").hidden = false;
  $("gameMeta").textContent = "";
  $("gameScore").textContent = `${s}/${n}`;
  $("gameVerdict").textContent = s === n ? "Perfect. You know your movies." : s >= n * 0.7 ? "Great memory." : s >= n * 0.4 ? "Not bad. Rewatch night?" : "Time for a rewatch.";
  $("gameBest").textContent = s > best ? "New best score!" : `Best so far: ${best}/${n}`;
});
$("gameAgain").addEventListener("click", startGame);
$("gameTop").addEventListener("click", startGame);
$("gameClose").addEventListener("click", () => gameDlg.close());
gameDlg.addEventListener("click", (e) => { if (e.target === gameDlg) gameDlg.close(); });
