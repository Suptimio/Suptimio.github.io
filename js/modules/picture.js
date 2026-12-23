import attractor from "../pictures/attractor.js";
import flower from "../pictures/flower.js";
import fourier from "../pictures/fourier.js";
import pattern from "../pictures/pattern.js";
import pendulum from "../pictures/pendulum.js";
import swarm from "../pictures/swarm.js";
import { readRamp } from "../lib/ramp.js";
import { paused } from "./pause.js";

const PICTURES = { attractor, flower, fourier, pattern, pendulum, swarm };
const FRAME = 1000 / 60;

// Ein Bild und die Zahlen in seinem Code. Es rechnet nur, solange man es sieht und sich etwas ändert.
// Jedes Bild kennt build (Größe neu), step (ein Zeitschritt, false heißt fertig), paint, und settle: so viele Schritte, bis es als Standbild gut aussieht.
export default function picture(section) {
  const canvas = section.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const stage = { ctx, values: {}, pointer: { x: 0, y: 0, inside: false, down: false }, set };
  const inputs = Object.fromEntries([...section.querySelectorAll("[data-param]")].map((el) => [el.dataset.param, el]));
  const it = PICTURES[section.dataset.picture](stage);
  let visible = false, request = 0, last = 0, spare = 0, waiting = 0, dirty = true, fresh = true, intro = null;

  function set(name, value) {
    const el = inputs[name];
    if (el.matches("input")) stage.values[name] = el.value;
    else {
      const { min, max, step } = el.dataset;
      const digits = (step.split(".")[1] ?? "").length;
      const fit = Math.min(max, Math.max(min, Math.round(value / step) * step));
      if (stage.values[name] === Number(fit.toFixed(digits))) return;
      stage.values[name] = Number(fit.toFixed(digits));
      el.textContent = fit.toFixed(digits);
      el.setAttribute("aria-valuenow", el.textContent);
    }
    if (stage.width) it.change?.(name);
    fresh = true;
    wake();
  }

  function look() {
    stage.ramp = readRamp();
    stage.ink = getComputedStyle(section).color;
    wake();
  }
  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || (width === stage.width && height === stage.height)) return;
    Object.assign(stage, { width, height, ratio: Math.min(devicePixelRatio, 2) });
    canvas.width = Math.round(width * stage.ratio);
    canvas.height = Math.round(height * stage.ratio);
    ctx.setTransform(stage.ratio, 0, 0, stage.ratio, 0, 0);
    it.build();
    fresh = true;
    wake();
  }

  // Angehalten: bis zum Standbild vorrechnen, aber in kleinen Häppchen, damit die Seite nicht hängt.
  function wake() {
    dirty = true;
    waiting = paused() && fresh ? it.settle : 0;
    if (visible && !request) { last = performance.now(); request = requestAnimationFrame(tick); }
  }
  function tick(now) {
    request = 0;
    if (!visible || !stage.width) return;
    let busy = false;
    if (waiting) {
      const until = performance.now() + 12;
      while (waiting && performance.now() < until) { it.step(); waiting -= 1; }
      busy = waiting > 0;
      if (!busy) { fresh = false; it.paint(); }
    } else if (paused()) {
      if (dirty) it.paint();
    } else {
      spare = Math.min(spare + now - last, 2 * FRAME);
      busy = true;
      fresh = false;
      if (spare > FRAME - 2) {
        spare -= FRAME;
        if (intro) play(now);
        busy = it.step() !== false || Boolean(intro);
        it.paint();
      }
    }
    dirty = false;
    last = now;
    if (busy) request = requestAnimationFrame(tick);
  }

  // Beim ersten Ansehen läuft eine Zahl von selbst auf ihren Wert, damit man sieht, was sie tut.
  function play(now) {
    intro.since ??= now;
    const t = Math.min(1, (now - intro.since) / intro.lasts);
    const { name, from, to } = intro;
    if (t === 1) intro = null;
    set(name, from + (to - from) * (1 - (1 - t) ** 3));
  }

  for (const [name, el] of Object.entries(inputs)) {
    if (el.matches("input")) {
      stage.values[name] = el.value;
      el.addEventListener("input", () => set(name));
      continue;
    }
    const { min, max, step, from, label } = el.dataset;
    const start = Number(el.textContent);
    stage.values[name] = start;
    if (from && !paused()) { intro = { name, from: Number(from), to: start, lasts: 3200 }; set(name, intro.from); }
    el.tabIndex = 0;
    for (const [key, value] of Object.entries({ role: "slider", "aria-label": label, "aria-valuemin": min, "aria-valuemax": max, "aria-valuenow": el.textContent })) el.setAttribute(key, value);
    let grip = null;
    el.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      intro = null;
      el.focus({ preventScroll: true });
      el.setPointerCapture(event.pointerId);
      grip = { x: event.clientX, value: stage.values[name] };
    });
    // 300 Pixel ziehen geht einmal durch den ganzen Bereich, mit Umschalt zehnmal feiner.
    el.addEventListener("pointermove", (event) => { if (grip) set(name, grip.value + ((event.clientX - grip.x) / (event.shiftKey ? 3000 : 300)) * (max - min)); });
    for (const type of ["pointerup", "pointercancel"]) el.addEventListener(type, () => { grip = null; });
    el.addEventListener("dblclick", () => set(name, start));
    el.addEventListener("keydown", (event) => {
      const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key];
      if (!way && event.key !== "Home" && event.key !== "End") return;
      event.preventDefault();
      intro = null;
      set(name, way ? stage.values[name] + way * step : event.key === "Home" ? min : max);
    });
  }

  const track = (event) => {
    const box = canvas.getBoundingClientRect();
    Object.assign(stage.pointer, { x: event.clientX - box.left, y: event.clientY - box.top });
  };
  canvas.addEventListener("pointermove", (event) => {
    track(event);
    stage.pointer.inside = event.pointerType === "mouse" || stage.pointer.down;
    if (stage.pointer.down) it.drag?.("move");
    if (!paused() || it.settle === 1) wake();
  });
  canvas.addEventListener("pointerdown", (event) => {
    track(event);
    canvas.setPointerCapture(event.pointerId);
    stage.pointer.inside = stage.pointer.down = true;
    it.drag?.("start");
    wake();
  });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, (event) => {
    stage.pointer.down = false;
    if (event.pointerType !== "mouse") stage.pointer.inside = false;
    wake();
  });
  canvas.addEventListener("pointerleave", () => { stage.pointer.inside = false; wake(); });

  section.classList.add("live");
  look();
  resize();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); }).observe(canvas);
  addEventListener("themechange", look);
  addEventListener("pausechange", wake);
}
