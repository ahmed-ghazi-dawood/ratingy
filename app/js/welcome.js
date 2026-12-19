// The first visit: two names, in front of a slow wall of posters.
import { $, NAMES, setNames } from "./util.js";
import { posterImg } from "./tmdb.js";

const COLUMNS = 9, ROWS = 5;

export function welcome(movies) {
  return new Promise((done) => {
    const box = $("welcome"), page = document.querySelector(".wrap");
    // every column moves the other way from the one beside it; its posters are there twice, so the loop has no end
    $("wWall").innerHTML = Array.from({ length: COLUMNS }, (_, c) => {
      const posters = Array.from({ length: ROWS }, (_, r) => movies[((c * ROWS + r) * 8) % movies.length]).map((m) => `<div>${posterImg(m, "w342", 'decoding="async"')}</div>`).join("");
      return `<div class="w-col" style="--time:${64 + ((c * 17) % 5) * 7}s"><div>${posters}${posters}</div></div>`;
    }).join("");
    box.hidden = false;
    page.inert = true;
    document.body.classList.add("welcoming");
    if (matchMedia("(hover: hover)").matches) $("wA").focus(); // on a phone this would open the keyboard over everything

    $("wForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const clean = (el, fallback) => el.value.replace(/\s+/g, " ").trim() || fallback;
      setNames(clean($("wA"), NAMES.a), clean($("wB"), NAMES.b));
      page.inert = false;
      document.body.classList.remove("welcoming");
      document.body.classList.add("arriving");
      box.classList.add("leaving");
      setTimeout(() => { box.remove(); document.body.classList.remove("arriving"); }, 1400);
      scrollTo(0, 0);
      done();
    }, { once: true });
  });
}
