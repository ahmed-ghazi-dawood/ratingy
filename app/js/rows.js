// Poster rows: arrows on hover, a fade where there is more to see, and a glass pill you can drag to scroll.
const rowUpdaters = [];
export function setupRow(row) {
  const wrap = row.parentElement, track = wrap.querySelector(".glass-scroll"), thumb = track.querySelector(".glass-thumb");
  const max = () => Math.max(0, row.scrollWidth - row.clientWidth);
  const thumbW = () => thumb.offsetWidth || 76; // a short, fixed-size pill
  const update = () => {
    wrap.classList.toggle("can-left", row.scrollLeft > 4);
    wrap.classList.toggle("can-right", row.scrollLeft + row.clientWidth < row.scrollWidth - 4);
    // the glass pill: a short fixed-size pill, positioned like the scroll
    const w = thumbW(), room = track.clientWidth - w;
    thumb.style.left = (max() ? (row.scrollLeft / max()) * room : 0) + "px";
  };
  row.addEventListener("scroll", update, { passive: true });
  // drag the pill to scroll; click the track to jump there
  let drag = null;
  thumb.addEventListener("pointerdown", (e) => {
    e.preventDefault(); e.stopPropagation();
    thumb.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, start: row.scrollLeft };
    row.style.scrollBehavior = "auto";
    track.classList.add("dragging");
  });
  thumb.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const room = track.clientWidth - thumbW();
    row.scrollLeft = drag.start + ((e.clientX - drag.x) / Math.max(1, room)) * max();
    update(); // follow the pointer right away, without waiting for the scroll event
  });
  const endDrag = () => { if (!drag) return; drag = null; row.style.scrollBehavior = ""; track.classList.remove("dragging"); };
  thumb.addEventListener("pointerup", endDrag);
  thumb.addEventListener("pointercancel", endDrag);
  track.addEventListener("pointerdown", (e) => {
    if (e.target === thumb) return;
    const r = track.getBoundingClientRect(), w = thumbW();
    const ratio = Math.min(1, Math.max(0, (e.clientX - r.left - w / 2) / Math.max(1, r.width - w)));
    row.scrollTo({ left: ratio * max() });
  });
  wrap.querySelector(".row-nav.prev").addEventListener("click", () => row.scrollBy({ left: -row.clientWidth * 0.85 }));
  wrap.querySelector(".row-nav.next").addEventListener("click", () => row.scrollBy({ left: row.clientWidth * 0.85 }));
  rowUpdaters.push(update);
  return update;
}
window.addEventListener("resize", () => rowUpdaters.forEach((u) => u()));
