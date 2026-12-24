import { chains, events } from "../../content/chains.js";
import { createBus } from "../world/bus.js";
import { createNoise, createRandom } from "../world/noise.js";
import { createWeather } from "../world/weather.js";
import { SCENES } from "../world/scenes/index.js";
import { paused } from "./pause.js";

const TILE = 600, SPARE = 220;

// Die Welt hinter der ganzen Seite. Was wo liegt, steht im HTML:
// data-stratum: hier beginnt eine Schicht. data-scene: Platz für eine Szene aus js/world/scenes/.
// data-flat: Text, dem weicht alles aus. data-perch: auf diesen Buchstaben sitzen Vögel.
//
// Alles, was still steht, wird einmal in Kacheln gemalt, die mit der Seite scrollen.
// Alles, was lebt, malt in eine einzige Leinwand, die immer dort liegt, wo man gerade ist.
export default function start(root) {
  const sheet = root.querySelector(".world-sheet"), canvas = root.querySelector("canvas"), ctx = canvas.getContext("2d");
  const styles = getComputedStyle(document.documentElement), log = document.querySelector("[data-log]"), depth = document.querySelector("[data-depth]");
  let world, scenes = [], tiles = [], asked = 0, last = 0, anchor = 0, colors = {};
  const mouse = { x: 0, y: 0, speed: 0, until: 0 };

  const all = (name) => [...document.querySelectorAll(`[data-${name}]`)];
  const boxOf = (el) => {
    const { left, right, top, bottom } = el.getBoundingClientRect(), y = scrollY;
    return { left, right, top: top + y, bottom: bottom + y, width: right - left, height: bottom - top };
  };

  // Seite vermessen und alle Szenen neu aufstellen.
  function survey() {
    const width = root.clientWidth, height = root.clientHeight, random = createRandom(2026);
    const bus = createBus(chains), flats = all("flat").map(boxOf).filter((b) => b.width);
    world = {
      width, height, random, flats, all, boxOf, noise: createNoise(random),
      s: Math.max(0.55, Math.min(1.25, width / 1280)),
      on: bus.on, emit: bus.emit, weather: createWeather(bus),
      // Farben stehen in css/world.css als --w-…
      ink: new Proxy({}, { get: (_, key) => colors[key] ??= styles.getPropertyValue(`--w-${key}`).trim() }),
      dark: () => document.documentElement.dataset.theme === "dark",
      pointer: null, scare: [], food: [], perches: [],
      view: { top: scrollY, bottom: scrollY + innerHeight, height: innerHeight },
      shown: (top, bottom, room = 0) => bottom > world.view.top - room && top < world.view.bottom + room,
      inFlat: (x, y, room = 12) => flats.some((b) => x > b.left - room && x < b.right + room && y > b.top - room && y < b.bottom + room),
    };
    world.step = bus.step;
    scenes = SCENES.map((make) => {
      const el = make.scene && document.querySelector(`[data-scene="${make.scene}"]`);
      return make.scene && !el ? null : make(world, el && boxOf(el));
    }).filter(Boolean);
    bus.on("*", tell);

    sheet.replaceChildren();
    tiles = Array.from({ length: Math.ceil(height / TILE) }, (_, i) => {
      const el = document.createElement("canvas");
      el.style.top = `${i * TILE}px`;
      sheet.append(el);
      return { el, top: i * TILE, done: false };
    });
    Object.assign(canvas.style, { width: `${width}px` });
    settle();
  }

  // Ein paar Sekunden vorspulen, damit schon beim ersten Bild alles an seinem Platz ist.
  function settle() {
    look();
    for (let n = 0; n < 60; n += 1) live(2, true);
  }

  // Das Protokoll zeigt die Kette, zu der das letzte Ereignis gehört.
  let told = [], quiet = 0;
  function tell({ name, from }) {
    told = from && told.at(-1) === from ? [...told, name].slice(-3) : from ? [from, name] : [name];
    if (log && !quiet) log.textContent = told.map((n) => events[n]).join(" → ");
    for (const step of all("event")) step.classList.toggle("on", step.dataset.event === name);
  }

  function* paint(tile) {
    const ratio = Math.min(devicePixelRatio, 2), pen = tile.el.getContext("2d"), bottom = Math.min(world.height, tile.top + TILE);
    if (!tile.el.style.width || tile.el.width === 0) {
      Object.assign(tile.el, { width: Math.round(world.width * ratio), height: Math.round(TILE * ratio) });
      Object.assign(tile.el.style, { width: `${world.width}px`, height: `${TILE}px` });
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, -tile.top * ratio);
    pen.clearRect(0, tile.top, world.width, TILE);
    for (const scene of scenes) {
      if (!scene.paint || scene.top > bottom + 40 || scene.bottom < tile.top - 40) continue;
      pen.save();
      scene.paint(pen, { top: tile.top, bottom });
      pen.restore();
      yield;
    }
    tile.done = true;
  }

  const near = (tile, room) => tile.top + TILE > scrollY - room && tile.top < scrollY + innerHeight + room;
  // Je Bild nur ein paar Millisekunden malen, dann ruckelt das Scrollen nicht.
  let work = null;
  function supply(budget = 5) {
    const until = performance.now() + budget, missing = () => tiles.find((t) => !t.done && near(t, 0)) ?? tiles.find((t) => !t.done && near(t, 1400));
    while (performance.now() < until) {
      const next = work ? null : missing();
      if (!work && !next) return false;
      work ??= paint(next);
      if (work.next().done) work = null;
    }
    // Weit entfernte Kacheln geben ihren Speicher frei.
    for (const t of tiles) if (t.done && !near(t, 3600)) { t.el.width = t.el.height = 0; t.done = false; }
    return Boolean(work ?? missing());
  }

  function look() {
    const h = innerHeight;
    Object.assign(world.view, { top: scrollY, bottom: scrollY + h, height: h });
  }
  function live(dt, silent = false) {
    quiet = silent;
    world.scare.length = 0;
    if (world.pointer) world.scare.push({ ...world.pointer, reach: 110, force: 0.5 + Math.min(0.8, mouse.speed * 0.02) });
    world.weather.step(dt);
    if (!silent) world.step(dt);
    for (const scene of scenes) if (scene.step && (scene.always || world.shown(scene.top, scene.bottom, 260))) scene.step(dt);
    quiet = 0;
  }
  function draw() {
    const { width, view } = world, ratio = Math.min(devicePixelRatio, width > 1100 ? 1.5 : 2), high = view.height + 2 * SPARE;
    const w = Math.round(width * ratio), h = Math.round(high * ratio);
    if (canvas.width !== w || canvas.height !== h) { Object.assign(canvas, { width: w, height: h }); canvas.style.height = `${high}px`; }
    // Die Leinwand scrollt mit der Seite und springt erst nach, wenn der Rand knapp wird. So zittert auf dem Handy nichts.
    const goal = view.top - SPARE;
    if (Math.abs(goal - anchor) > SPARE * 0.6) { anchor = goal; canvas.style.transform = `translateY(${anchor}px)`; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const shake = paused() ? 0 : world.weather.quake * 5;
    ctx.setTransform(ratio, 0, 0, ratio, shake * Math.sin(world.weather.time * 1.9) * ratio, (-anchor + shake * Math.cos(world.weather.time * 2.3)) * ratio);
    for (const scene of scenes) {
      if (!scene.draw || !(scene.always || world.shown(scene.top, scene.bottom, 60))) continue;
      ctx.save();
      scene.draw(ctx);
      ctx.restore();
    }
    if (depth) depth.textContent = `${Math.round(world.meters?.() ?? 0).toLocaleString("de").replace("-", "−")} m`;
  }

  function wake() { asked ||= requestAnimationFrame(tick); }
  function tick(now) {
    asked = 0;
    const more = supply(), dt = Math.min(2.5, Math.max(0.2, (now - last) / 16.67));
    last = now;
    look();
    if (!paused()) {
      world.pointer = now < mouse.until ? { x: mouse.x, y: mouse.y + scrollY } : null;
      if (world.pointer) world.weather.blow(mouse.speed);
      mouse.speed *= 0.8;
      live(dt);
    }
    draw();
    if (more || !paused()) wake();
  }

  addEventListener("pointermove", (event) => {
    mouse.speed = Math.max(mouse.speed, Math.min(120, Math.hypot(event.clientX - mouse.x, event.clientY - mouse.y)));
    if (performance.now() > mouse.until) mouse.speed = 0;
    Object.assign(mouse, { x: event.clientX, y: event.clientY, until: performance.now() + (event.pointerType === "mouse" ? 5000 : 900) });
  }, { passive: true });
  // Antippen darf man alles, was kein Text und kein Knopf ist. Die oberste Szene, die etwas damit anfangen kann, bekommt es.
  addEventListener("click", (event) => {
    if (paused() || event.target.closest("a, button, input, dialog, iframe, img, p, h1, h2, h3, dl") || String(getSelection())) return;
    const x = event.clientX, y = event.clientY + scrollY;
    [...scenes].reverse().some((scene) => scene.poke && y > scene.top && y < scene.bottom && scene.poke(x, y));
  });
  addEventListener("scroll", wake, { passive: true });
  addEventListener("pausechange", wake);
  addEventListener("themechange", () => {
    colors = {}; work = null;
    for (const tile of tiles) tile.done = false;
    look(); supply(400); draw(); wake();
  });
  for (const button of all("trigger")) {
    button.addEventListener("click", () => {
      if (paused()) document.querySelector("[data-pause]").click();
      world.emit(button.dataset.trigger);
    });
    button.disabled = false;
  }
  for (const button of all("lift")) {
    button.addEventListener("click", () => rideUp());
    button.hidden = false;
  }

  survey();
  supply(400);
  draw();
  wake();
  // Geht eine Demo auf, ändert sich die Höhe der Seite. Sobald Ruhe ist, wird neu vermessen.
  let later = 0;
  new ResizeObserver(() => {
    if (root.clientWidth === world.width && Math.abs(root.clientHeight - world.height) < 2) return;
    clearTimeout(later);
    later = setTimeout(() => { work = null; survey(); supply(60); draw(); wake(); }, 180);
  }).observe(root);
}

// Mit dem Aufzug nach oben: eine Fahrt durch alle Schichten. Wer selbst scrollt oder tippt, steigt aus.
function rideUp() {
  const from = scrollY, start = performance.now(), long = Math.min(9000, 2500 + from * 0.5), stop = new AbortController();
  if (paused()) return scrollTo({ top: 0, behavior: "instant" });
  for (const name of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(name, () => stop.abort(), { signal: stop.signal, passive: true });
  requestAnimationFrame(function ride(now) {
    if (stop.signal.aborted) return;
    const t = Math.max(0, Math.min(1, (now - start) / long)), ease = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    scrollTo({ top: from * (1 - ease), behavior: "instant" });
    if (t < 1) requestAnimationFrame(ride);
    else stop.abort();
  });
}
