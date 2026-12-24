import { drawLines } from "../map/draw.js";
import { createLand } from "../map/land.js";
import { createLife } from "../map/life.js";
import { createRandom } from "../map/noise.js";
import { createRelief } from "../map/relief.js";
import { createRoutes, measure, round } from "../map/route.js";
import { createTown } from "../map/town.js";
import { paused } from "./pause.js";
import { reveal } from "./theme.js";

const TILE = 480;

// Die Landkarte hinter der ganzen Seite. Was wo liegt, bestimmen Attribute im HTML:
// data-flat: Text, hier wird es eben und nichts läuft durch. data-peak: dieses Wort wird ein Gebirge.
// data-stop: hier kommt der Wanderweg vorbei. data-town: hier steht ein Ort. data-rail: hier fährt der Zug.
// data-spring: hier entspringt der Fluss. data-coast: ab hier ist Meer.
export default function map(root) {
  const sheet = root.querySelector(".map-sheet"), styles = getComputedStyle(root);
  const show = { relief: true, lines: true, water: true, trail: true, forest: true, houses: true };
  const sun = { x: innerWidth * 0.2, y: innerHeight * 0.2, z: 360 }, mouse = { x: 0, y: 0, until: 0 };
  let seed = 2026, width = 0, height = 0, land = null, plan = null, tiles = [], life = null, asked = 0, ink = {};

  const all = (name) => [...document.querySelectorAll(`[data-${name}]`)];
  const boxOf = (el) => {
    const { left, right, top, bottom } = el.getBoundingClientRect();
    return { left, right, top: top + scrollY, bottom: bottom + scrollY };
  };
  const middle = (b) => [(b.left + b.right) / 2, (b.top + b.bottom) / 2];

  // Die Wörter unsichtbar nachzeichnen und weichzeichnen: aus Buchstaben werden Berge mit steilen Flanken.
  function readName() {
    const words = all("peak");
    if (!words.length) return null;
    const cell = width < 700 ? 1.5 : 3, boxes = words.map(boxOf), pad = 24;
    const box = { left: Math.min(...boxes.map((b) => b.left)) - pad, right: Math.max(...boxes.map((b) => b.right)) + pad, top: Math.min(...boxes.map((b) => b.top)) - pad, bottom: Math.max(...boxes.map((b) => b.bottom)) + pad };
    const cols = Math.ceil((box.right - box.left) / cell), rows = Math.ceil((box.bottom - box.top) / cell);
    const pen = new OffscreenCanvas(cols, rows).getContext("2d", { willReadFrequently: true });
    pen.scale(1 / cell, 1 / cell);
    for (const word of words) {
      const style = getComputedStyle(word), range = document.createRange();
      range.selectNodeContents(word);
      const line = range.getBoundingClientRect();
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      pen.fontStretch = "expanded";
      pen.letterSpacing = style.letterSpacing;
      const { width: wide, fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText(word.textContent);
      pen.save();
      pen.translate(line.left - box.left, line.top + scrollY - box.top + (line.height - up - down) / 2 + up);
      pen.scale(line.width / wide, 1); // falls der Browser Breite oder Abstand der Schrift hier nicht kennt
      pen.fillText(word.textContent, 0, 0);
      pen.restore();
    }
    const { data } = pen.getImageData(0, 0, cols, rows);
    let value = Float32Array.from({ length: cols * rows }, (_, i) => data[i * 4 + 3] / 255);
    for (let n = 0; n < (width < 700 ? 1 : 2); n += 1) {
      const next = new Float32Array(value.length);
      for (let r = 1; r < rows - 1; r += 1) for (let c = 1; c < cols - 1; c += 1) {
        const i = r * cols + c;
        next[i] = (4 * value[i] + 2 * (value[i - 1] + value[i + 1] + value[i - cols] + value[i + cols]) + value[i - cols - 1] + value[i - cols + 1] + value[i + cols - 1] + value[i + cols + 1]) / 16;
      }
      value = next;
    }
    const at = (x, y) => {
      const c = (x - box.left) / cell - 0.5, r = (y - box.top) / cell - 0.5, k = Math.floor(c), n = Math.floor(r);
      if (k < 0 || n < 0 || k >= cols - 1 || n >= rows - 1) return 0;
      const i = n * cols + k, u = c - k, v = r - n;
      return (value[i] * (1 - u) + value[i + 1] * u) * (1 - v) + (value[i + cols] * (1 - u) + value[i + cols + 1] * u) * v;
    };
    return { box, at };
  }

  // Vermessen: Seite ablesen, Gelände berechnen, Wege suchen, Orte bauen.
  function survey() {
    width = root.clientWidth; height = root.clientHeight;
    const flats = all("flat").map(boxOf).filter((b) => b.right > b.left);
    const coast = all("coast").map(boxOf)[0]?.top ?? height * 1.02, name = readName();
    if (name) flats.push({ ...name.box, name: true });
    land = createLand({ width, height, coast, seed, flats, name });
    const random = createRandom(seed + 1), cell = width < 700 ? 9 : 14;
    const routes = createRoutes({ width, height: Math.min(height, coast + 120), cell, land });
    const blocked = new Uint8Array(routes.z.length);
    const mark = (b, room, value) => {
      for (let y = b.top - room; y < b.bottom + room + cell; y += cell) for (let x = b.left - room; x < b.right + room + cell; x += cell) {
        const px = Math.min(x, b.right + room), py = Math.min(y, b.bottom + room);
        if (px > 0 && py > 0 && px < width && py < routes.rows * cell) blocked[routes.index(px, py)] = Math.max(value, blocked[routes.index(px, py)]);
      }
    };
    for (const b of flats) { mark(b, 34, 1); mark(b, 6, 40); }
    // Was ein Schritt kostet: nie durch Text, ungern dicht daran, und ein wenig Laune, damit nichts schnurgerade läuft.
    const { z } = routes, mood = Float32Array.from(z, (_, i) => 4 * Math.abs(land.noise(routes.x(i) / 95 + 60, routes.y(i) / 95)));
    const inside = (i) => blocked[i] + mood[i];
    const low = (i) => Math.max(0, 1 + (z[i] - land.slope(routes.y(i))) / 260);
    const walk = (a, b, long) => long * (1 + inside(b)) + 1.5 * Math.abs(z[b] - z[a]);
    const flow = (a, b, long) => long * (1 + inside(b) + 2.2 * low(b)) + 3 * Math.max(0, z[b] - z[a]);
    const roll = (a, b, long) => long * (1 + inside(b) + (routes.y(b) < rails.top + 70 || routes.y(b) > rails.bottom - 40 ? 3 : 0)) + 1.5 * Math.abs(z[b] - z[a]);

    const stops = all("stop").map(boxOf).filter((b) => b.right > b.left).map(middle);
    const legs = stops.slice(1).flatMap((to, i) => routes.find(stops[i], to, walk).slice(i ? 1 : 0));
    const spring = all("spring").map(boxOf).map(middle)[0];
    const trail = legs.length > 1 ? measure(round(legs, 2)) : null;
    // Der Fluss hält Abstand zum Weg und endet, wo das Meer beginnt.
    for (const [x, y] of legs) mark({ left: x, right: x, top: y, bottom: y }, 16, 14);
    let stream = spring ? round(routes.find(spring, [width * (0.25 + 0.5 * random()), coast + 100], flow), 3) : [];
    const mouth = stream.findIndex(([x, y]) => land.height(x, y) < -4);
    if (mouth > 0) stream = stream.slice(0, mouth + 1);
    const river = stream.length > 1 ? measure(stream) : null, rails = all("rail").map(boxOf)[0];
    const rail = rails && measure(round(routes.find([1, rails.top + (rails.bottom - rails.top) * 0.6], [width - 1, rails.top + (rails.bottom - rails.top) * 0.35], roll), 3));

    // Kästchen, durch die ein Weg läuft: Dort wächst kein Baum und steht kein Haus.
    const used = new Set();
    for (const [route, room] of [[trail, 9], [river, 12], [rail, 11]]) for (const [x, y] of route?.path ?? []) {
      for (let dy = -room; dy <= room; dy += 6) for (let dx = -room; dx <= room; dx += 6) used.add(Math.floor((x + dx) / 6) + Math.floor((y + dy) / 6) * 4096);
    }
    const clear = (x, y) => !used.has(Math.floor(x / 6) + Math.floor(y / 6) * 4096);
    const inFlat = (x, y, room = 14) => flats.some((b) => x > b.left - room && x < b.right + room && y > b.top - room && y < b.bottom + room);
    const towns = all("town").map(boxOf).filter((b) => b.right > b.left).map((b) => {
      const [x, y] = middle(b);
      return createTown({ x, y, rx: (b.right - b.left) / 2, ry: (b.bottom - b.top) / 2, random, free: (px, py) => px > 4 && px < width - 4 && clear(px, py) && !inFlat(px, py, 12) && land.height(px, py) > 8 });
    });
    const built = new Set(towns.flatMap((t) => t.houses).flatMap((h) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => Math.floor(h.x / 14) + a + (Math.floor(h.y / 14) + b) * 4096))));

    // Wald: Jeder Baum hat ein Feld im Raster und rückt darin zufällig zur Seite. So stehen nie zwei aufeinander.
    const FIELD = 11;
    function* trees(from, to) {
      for (let r = Math.floor(from / FIELD); r * FIELD < to; r += 1) for (let c = 0; c * FIELD < width; c += 1) {
        const luck = createRandom(seed * 7919 + r * 4099 + c), x = (c + 0.2 + 0.6 * luck() + (r % 2) / 2) * FIELD, y = (r + 0.2 + 0.6 * luck()) * FIELD;
        const wood = land.noise(x / 170 + 40, y / 170) + 0.35 * land.noise(x / 45, y / 45 + 9);
        if (wood < 0.12 + 0.12 * luck()) continue;
        if (!clear(x, y) || built.has(Math.floor(x / 14) + Math.floor(y / 14) * 4096) || inFlat(x, y)) continue;
        const h = land.height(x, y);
        if (h > 25 && h < 1750 - 300 * luck()) yield { x, y, r: 2.4 + 2.1 * luck() };
      }
    }
    plan = { flats: flats.filter((b) => !b.name), stops, trail, river, rail, towns, trees, coast };

    sheet.replaceChildren();
    tiles = Array.from({ length: Math.ceil(height / TILE) }, (_, i) => {
      const el = document.createElement("div");
      el.style.top = `${i * TILE}px`;
      sheet.append(el);
      const fine = name && i * TILE < name.box.bottom;
      return { el, top: i * TILE, cell: !fine ? 4 : width < 700 ? 1.5 : 3, inFlat };
    });
    life = createLife(root.querySelector(".map-life"), { width, height, plan, land, random, inFlat });
    for (const el of all("seed")) el.textContent = seed;
  }

  function* gridOf({ top, cell }) {
    const cols = Math.ceil(width / cell) + 1, rows = TILE / cell + 1, z = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) z[r * cols + c] = land.height(c * cell, top + r * cell);
      if (r % 24 === 23) yield;
    }
    // Der Fluss gräbt sich ein Tal.
    if (plan.river) {
      const cut = new Float32Array(z.length), reach = 30;
      for (const [x, y] of plan.river.path) {
        if (y < top - reach || y > top + TILE + reach) continue;
        for (let r = Math.max(0, Math.ceil((y - top - reach) / cell)); r <= Math.min(rows - 1, (y - top + reach) / cell); r += 1) {
          for (let c = Math.max(0, Math.ceil((x - reach) / cell)); c <= Math.min(cols - 1, (x + reach) / cell); c += 1) {
            const d = 1 - Math.hypot(c * cell - x, r * cell + top - y) / reach;
            if (d > 0) cut[r * cols + c] = Math.max(cut[r * cols + c], 34 * d * d * (3 - 2 * d));
          }
        }
      }
      for (let i = 0; i < z.length; i += 1) if (z[i] > 0) z[i] = Math.max(1, z[i] - cut[i]);
    }
    return { z, cols, rows, cell };
  }

  // Ein Stück in vielen kleinen Schritten, nach jedem yield darf der Browser dazwischen.
  function* build(tile) {
    tile.grid ??= yield* gridOf(tile);
    yield;
    const { cols, rows, cell } = tile.grid, ratio = Math.min(devicePixelRatio, 2);
    if (!tile.relief) {
      tile.relief = document.createElement("canvas"); tile.lines = document.createElement("canvas");
      Object.assign(tile.relief, { width: cols, height: rows });
      Object.assign(tile.relief.style, { left: `${-cell / 2}px`, top: `${-cell / 2}px`, width: `${cols * cell}px`, height: `${rows * cell}px` });
      Object.assign(tile.lines, { width: Math.round(width * ratio), height: Math.round(TILE * ratio) });
      Object.assign(tile.lines.style, { width: `${width}px`, height: `${TILE}px` });
    }
    const shade = createRelief(tile.grid, document.documentElement.dataset.theme);
    yield;
    const ctx = tile.lines.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, tile.lines.width, tile.lines.height);
    ctx.setTransform(ratio, 0, 0, ratio, 0, -tile.top * ratio);
    yield* drawLines(ctx, { grid: tile.grid, top: tile.top, height: TILE, width, map: plan, show, ink, inFlat: tile.inFlat });
    tile.shade = shade;
    light(tile);
    if (!tile.relief.isConnected) tile.el.replaceChildren(tile.relief, tile.lines);
  }
  function light(tile) {
    tile.shade(tile.relief.getContext("2d"), { x: sun.x, y: sun.y + scrollY - tile.top, z: sun.z }, show.relief);
  }

  const near = (tile, room) => tile.top + TILE > scrollY - room && tile.top < scrollY + innerHeight + room;
  function look() {
    work = null;
    ink = Object.fromEntries(["contour", "water", "tree", "leaf", "house", "lit", "trail", "rail", "halo", "shade"].map((k) => [k, styles.getPropertyValue(`--map-${k}`).trim()]));
    for (const tile of tiles) if (near(tile, 0)) for (const _ of build(tile)); else tile.shade = null;
    wake();
  }
  // Je Bild nur ein paar Millisekunden nachladen, dann ruckelt das Scrollen nicht. Weit entfernte Stücke geben ihren Speicher frei.
  let work = null;
  function supply() {
    const until = performance.now() + 5, missing = () => tiles.find((t) => !t.shade && near(t, 0)) ?? tiles.find((t) => !t.shade && near(t, 1100));
    while (performance.now() < until) {
      const next = work ? null : missing();
      if (!work && !next) break;
      work ??= build(next);
      if (work.next().done) work = null;
    }
    if (!work) for (const t of tiles) if (t.relief && !near(t, 2600)) { t.el.replaceChildren(); t.relief = t.lines = t.shade = t.grid = null; }
    return Boolean(work ?? missing());
  }

  let frame = 0, lit = { x: 0, y: 0, scroll: 0 };
  function wake() { if (!asked) asked = requestAnimationFrame(tick); }
  function tick(now) {
    asked = 0;
    const more = supply();
    if (!paused()) {
      const led = now < mouse.until;
      // Ohne Zeiger zieht die Sonne langsam von selbst.
      const to = led ? mouse : { x: innerWidth * (0.5 + 0.55 * Math.cos(now * 0.00013 + 2.4)), y: innerHeight * (0.34 + 0.4 * Math.sin(now * 0.00017 + 3.6)) };
      sun.x += (to.x - sun.x) * (led ? 0.14 : 0.03);
      sun.y += (to.y - sun.y) * (led ? 0.14 : 0.03);
      frame += 1;
      const moved = Math.hypot(sun.x - lit.x, sun.y - lit.y) + Math.abs(scrollY - lit.scroll);
      if (moved > (led ? 1.5 : 5) && (led || frame % 2)) {
        lit = { x: sun.x, y: sun.y, scroll: scrollY };
        for (const tile of tiles) if (tile.shade && near(tile, 0)) light(tile);
      }
      life.step(now, led ? { x: mouse.x, y: mouse.y + scrollY } : null);
      wake();
    } else {
      life.still();
      if (more) wake();
    }
    for (const el of altitude) el.textContent = `${Math.round(life.altitude()).toLocaleString("de")} m`;
  }

  const altitude = all("altitude");
  const watch = (event) => Object.assign(mouse, { x: event.clientX, y: event.clientY, until: performance.now() + (event.pointerType === "mouse" ? 4000 : 1200) });
  addEventListener("pointermove", watch, { passive: true });
  addEventListener("pointerdown", watch, { passive: true });
  addEventListener("scroll", wake, { passive: true });
  addEventListener("pausechange", wake);
  addEventListener("themechange", look);
  for (const button of all("layer")) {
    button.addEventListener("click", () => {
      show[button.dataset.layer] = !show[button.dataset.layer];
      button.setAttribute("aria-checked", String(show[button.dataset.layer]));
      look();
    });
    button.disabled = false;
  }
  for (const button of all("reroll")) {
    button.addEventListener("click", () => {
      const box = button.getBoundingClientRect();
      reveal(box.left + box.width / 2, box.top + box.height / 2, () => { seed = 1 + Math.floor(Math.random() * 999999); survey(); look(); });
    });
    button.hidden = false;
  }
  survey();
  document.documentElement.classList.add("mapped");
  look();
  // Ändert sich die Seite, etwa weil eine Demo aufgeht, wird neu vermessen, sobald Ruhe ist.
  let later = 0;
  new ResizeObserver(() => {
    if (root.clientWidth === width && Math.abs(root.clientHeight - height) < 2) return;
    clearTimeout(later);
    later = setTimeout(() => { survey(); look(); }, 180);
  }).observe(root);
}
