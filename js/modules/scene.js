import lake from "../scenes/lake.js";
import meadow from "../scenes/meadow.js";
import slime from "../scenes/slime.js";
import tree from "../scenes/tree.js";
import { paused } from "./pause.js";

const SCENES = { lake, meadow, slime, tree };
const FRAME = 1000 / 60;

// Ein Hintergrund für einen einzelnen Abschnitt: <canvas data-scene="lake">.
// Eine Szene ist eine Funktion ({ width, height, random }) => { step(pointer), draw(ctx, { calm, glow }), still }.
// step gibt false zurück, wenn sich nichts geändert hat. still: Schritte bis zum Standbild. Gerechnet wird nur, was zu sehen ist.
export default function scene(canvas) {
  const ctx = canvas.getContext("2d");
  const section = canvas.parentElement;
  const pointer = { x: 0, y: 0, on: false, moved: 0 }, mouse = { x: 0, y: 0, until: 0 };
  let width = 0, height = 0, show = null, calm = [], glow = "", seen = false, asked = 0, last = 0, spare = 0, waiting = 0;

  function measure() {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight], own = canvas.getBoundingClientRect();
    if (!w || !h) return;
    calm = [...section.querySelectorAll("[data-calm]")].map((el) => el.getBoundingClientRect())
      .map((b) => ({ left: b.left - own.left - 12, right: b.right - own.left + 12, top: b.top - own.top - 10, bottom: b.bottom - own.top + 10 }));
    // Klappt am Handy die Adressleiste ein, ändert sich die Höhe kaum: dann nicht neu anfangen.
    if (w === width && Math.abs(h - height) < 2) return;
    [width, height] = [w, h];
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    show = SCENES[canvas.dataset.scene]({ width, height, random: Math.random });
    waiting = paused() ? show.still : 0;
    look();
  }
  function look() {
    const style = getComputedStyle(canvas);
    ctx.strokeStyle = ctx.fillStyle = style.color;
    glow = style.getPropertyValue("--glow");
    if (show) paint();
    wake();
  }
  function paint() {
    ctx.clearRect(0, 0, width, height);
    show.draw(ctx, { calm, glow });
  }
  function step() {
    const changed = show.step(pointer) !== false;
    pointer.moved = 0;
    if (show.perches && canvas.perches !== show.perches) { canvas.perches = show.perches; dispatchEvent(new Event("perches")); }
    return changed;
  }
  function wake() {
    if (!asked && seen && show) { last = performance.now(); asked = requestAnimationFrame(tick); }
  }
  function tick(now) {
    asked = 0;
    if (!seen) return;
    let changed = false;
    if (paused()) {
      const until = performance.now() + 10;
      while (waiting > 0 && performance.now() < until) { changed = step() || changed; waiting -= 1; }
      if (changed) paint();
      if (waiting > 0) wake();
      return;
    }
    waiting = 0;
    const own = canvas.getBoundingClientRect(), [x, y] = [mouse.x - own.left, mouse.y - own.top];
    pointer.on = now < mouse.until && x > 0 && y > 0 && x < width && y < height;
    if (pointer.on) pointer.moved = Math.hypot(x - pointer.x, y - pointer.y);
    [pointer.x, pointer.y] = [x, y];
    spare = Math.min(spare + now - last, 2 * FRAME);
    last = now;
    while (spare > FRAME - 2) { spare -= FRAME; changed = step() || changed; }
    if (changed) paint();
    asked = requestAnimationFrame(tick);
  }

  const watch = (event) => Object.assign(mouse, { x: event.clientX, y: event.clientY, until: performance.now() + (event.pointerType === "mouse" ? 1600 : 700) });
  addEventListener("pointermove", watch, { passive: true });
  addEventListener("pointerdown", watch, { passive: true });
  addEventListener("themechange", look);
  addEventListener("pausechange", wake);
  new ResizeObserver(measure).observe(section);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }, { rootMargin: "80px" }).observe(canvas);
}
