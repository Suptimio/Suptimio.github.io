import { still } from "../lib/motion.js";
import { createWisch } from "../lib/wisch.js";

// Projekte seitwärts: Ziehen mit der Maus, Pfeile, Trackpad und Tastatur. Bilder verwischen mit dem Tempo.
export default function strip(el) {
  const projects = [...el.children];
  const jumps = [...document.querySelectorAll("[data-jump]")];
  const arrows = document.querySelector("[data-arrows]");
  const edge = () => parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
  const starts = () => projects.map((p) => p.offsetLeft - edge());
  const atEnd = () => el.scrollLeft > el.scrollWidth - el.clientWidth - 2;
  const current = () => (atEnd() ? projects.length - 1 : starts().findLastIndex((x) => x <= el.scrollLeft + 80));

  function mark() {
    const now = Math.max(0, current());
    jumps.forEach((a, i) => (i === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    arrows.children[0].disabled = el.scrollLeft < 2;
    arrows.children[1].disabled = atEnd();
  }
  const glide = (left) => el.scrollTo({ left, behavior: still.matches ? "auto" : "smooth" });

  jumps.forEach((a, i) => a.addEventListener("click", (event) => {
    event.preventDefault();
    glide(starts()[i]);
  }));
  arrows.addEventListener("click", (event) => {
    const step = Number(event.target.closest("[data-step]")?.dataset.step ?? 0);
    if (step) glide(el.scrollLeft + step * el.clientWidth * 0.7);
  });

  /* Verwischen */
  const wisch = createWisch("wisch-projekte", el.querySelectorAll(".shot img, .source code"));
  let last = el.scrollLeft;
  let frame = 0;
  function smear() {
    const moving = wisch(el.scrollLeft - last);
    last = el.scrollLeft;
    frame = moving ? requestAnimationFrame(smear) : 0;
  }
  el.addEventListener("scroll", () => {
    mark();
    if (!frame) frame = requestAnimationFrame(smear);
  }, { passive: true });

  /* Ziehen mit Schwung */
  let drag = null;
  let coast = 0;
  el.addEventListener("pointerdown", (event) => {
    cancelAnimationFrame(coast);
    if (event.pointerType !== "mouse" || event.button !== 0 || event.target.closest("a, button, iframe, .project-text")) return;
    drag = { x: event.clientX, left: el.scrollLeft, moved: false, lastX: event.clientX, time: event.timeStamp, velocity: 0 };
  });
  addEventListener("pointermove", (event) => {
    if (!drag) return;
    if (!drag.moved && Math.abs(event.clientX - drag.x) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      el.classList.add("dragging");
    }
    const dt = Math.max(1, event.timeStamp - drag.time);
    drag.velocity = drag.velocity * 0.6 + ((drag.lastX - event.clientX) / dt) * 0.4;
    drag.lastX = event.clientX;
    drag.time = event.timeStamp;
    el.scrollLeft = drag.left - (event.clientX - drag.x);
  });
  const release = (event) => {
    if (!drag) return;
    let velocity = event.timeStamp - drag.time > 80 ? 0 : drag.velocity;
    drag = null;
    el.classList.remove("dragging");
    if (still.matches) return;
    let time = performance.now();
    const roll = (now) => {
      const dt = Math.min(32, now - time);
      time = now;
      el.scrollLeft += velocity * dt;
      velocity *= Math.exp(-dt / 325);
      if (Math.abs(velocity) > 0.03) coast = requestAnimationFrame(roll);
    };
    if (Math.abs(velocity) > 0.05) coast = requestAnimationFrame(roll);
  };
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  el.addEventListener("wheel", () => cancelAnimationFrame(coast), { passive: true });

  addEventListener("resize", mark);
  arrows.hidden = false;
  mark();
}
