import { createFlock, land, leave, step } from "../lib/flock.js";
import { createString, GRID, heightAt, pluck, swing } from "../lib/string.js";
import { paused } from "./pause.js";

const FRAME = 1000 / 60;
const GOLDEN = 137.508 * (Math.PI / 180);
const FAINT = [0.12, 0.5, 0.74, 0.95]; // Deckkraft: hinter Text, fern, mittel, nah

// Der Himmel hinter der ganzen Seite. Was die Vögel tun, bestimmen Attribute im HTML:
// data-sky: hier ist Platz zum Fliegen, data-sky="away": hier läuft ein anderer Hintergrund, der Schwarm wartet über dem Bild. data-calm: hier steht Text, drum herum fliegen.
// data-wire="0.4": Oberkante ist eine Saite zum Landen, die Zahl ist die Dichte. data-name: auf den Buchstaben landen. data-flower: als Sonnenblume landen.
// data-rule: Schalter für eine der drei Regeln.
export default function sky(canvas) {
  const ctx = canvas.getContext("2d");
  const rules = { apart: true, align: true, together: true };
  const seats = { x: [], y: [], taken: [], round: [], open: [], scroll: 0 };
  const pointer = { x: 0, y: 0, reach: 150, force: 0.9, startles: true, until: 0 };
  const falcon = { x: 0, y: 0, reach: 130, force: 0.3 };
  let width = 0, height = 0, pageHeight = 0, flock = null, skies = [], blocks = [], groups = [], last = 0, spare = 0, waiting = 0, asked = 0, sat = [];

  const boxOf = (el) => {
    const { left, right, top, bottom } = el.getBoundingClientRect();
    return { left, right, top: top + scrollY, bottom: bottom + scrollY };
  };
  const all = (name) => [...document.querySelectorAll(`[data-${name}]`)];
  const seat = (x, y, round = 0) => { seats.x.push(x); seats.y.push(y); seats.taken.push(0); seats.round.push(round); };

  // Plätze suchen: Leitungen, Oberkanten der Buchstaben, Kerne der Sonnenblume.
  function findSeats() {
    for (let i = 0; i < flock.count; i += 1) leave(flock, seats, i);
    for (const key of ["x", "y", "taken", "round", "open"]) seats[key] = [];
    groups = [];
    const group = (el, fill) => {
      const box = boxOf(el), from = seats.x.length;
      if (box.right > box.left) fill(box, el);
      groups.push({ el, box, from, to: seats.x.length, top: Math.min(...seats.y.slice(from)), bottom: Math.max(...seats.y.slice(from)) });
    };
    for (const el of all("wire")) group(el, ({ left, right, top }) => {
      const wave = Math.random() * 6, dense = Number(el.dataset.wire);
      for (let x = left + 6; x < right - 6; x += 7 + 2 * Math.random()) {
        if (Math.random() < dense * (1 + Math.sin(x * 0.011 + wave) + 0.5 * Math.sin(x * 0.037 + wave))) seat(x, top);
      }
    });
    for (const g of groups) { g.string = createString(g.box.right - g.box.left); g.el.classList.remove("swings"); }
    // Auf dem Baum (js/scenes/tree.js) sitzen sie als Blätter.
    for (const el of all("scene")) group(el, ({ left, top }) => { for (const [x, y] of el.perches ?? []) seat(left + x, top + y); });
    for (const el of all("name")) group(el, () => { for (const word of el.children) sitOnLetters(word); });
    for (const el of all("flower")) group(el, ({ left, right, top, bottom }) => {
      const radius = Math.min(right - left, bottom - top) / 2, seeds = Math.round(Math.min(1400, flock.count * 0.58));
      for (let n = 1; n < seeds; n += 1) {
        const out = radius * Math.sqrt(n / seeds);
        seat((left + right) / 2 + out * Math.cos(n * GOLDEN), (top + bottom) / 2 + out * Math.sin(n * GOLDEN), 1.2 + 1.5 * (n / seeds));
      }
    });
  }
  // Das Wort unsichtbar nachzeichnen und die obersten Pixel jeder Spalte lesen: wo es flach ist, kann ein Vogel sitzen.
  function sitOnLetters(word) {
    const style = getComputedStyle(word), box = word.getBoundingClientRect(), size = parseFloat(style.fontSize);
    const page = new OffscreenCanvas(Math.ceil(box.width) + 4, Math.ceil(size * 1.6)), pen = page.getContext("2d", { willReadFrequently: true });
    pen.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
    pen.letterSpacing = style.letterSpacing;
    const range = document.createRange();
    range.selectNodeContents(word);
    const line = range.getBoundingClientRect(), base = size * 1.2;
    const above = line.top + scrollY + pen.measureText("x").fontBoundingBoxAscent - base;
    pen.fillText(word.textContent, 0, base);
    const { data } = pen.getImageData(0, 0, page.width, page.height);
    const top = (x) => { for (let y = 0; y < page.height; y += 1) if (data[(y * page.width + x) * 4 + 3] > 120) return y; return Infinity; };
    // Nur auf hohen Buchstaben und ganz unten: Auf einem u oder a sähen zwei Vögel aus wie ein Umlaut.
    const tops = Array.from({ length: page.width }, (_, x) => top(x)), highest = Math.min(...tops);
    for (let x = 5; x < page.width - 5; x += 8) {
      const y = tops[x], flat = Math.abs(tops[x - 4] - y) < 2 && Math.abs(tops[x + 4] - y) < 2;
      if (flat && (y < highest + size * 0.05 || y > base - size * 0.09) && Math.random() < 0.7) seat(line.left + x, above + y);
    }
  }

  function measure() {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const page = document.body.offsetHeight;
    if (!w || (w === width && h === height && page === pageHeight)) return;
    if (w !== width || h !== height) {
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    const count = Math.round(Math.max(420, Math.min(2400, (w * h) / 560)));
    if (flock?.count !== count) {
      flock = createFlock(count, w, h);
      seats.taken = [];
      all("count").forEach((el) => { el.textContent = count.toLocaleString("de"); });
    }
    [width, height, pageHeight] = [w, h, page];
    skies = all("sky").map((el) => ({ ...boxOf(el), away: el.dataset.sky === "away" }));
    blocks = all("calm").map(boxOf).map((b) => ({ left: b.left - (b.left < 40 ? 300 : 14), right: b.right + (b.right > w - 40 ? 300 : 14), top: b.top - 16, bottom: b.bottom + 16 }));
    findSeats();
    look();
  }

  // Der größte sichtbare freie Platz ist das Zuhause des Schwarms.
  function home(time) {
    let best = null, most = 0;
    for (const s of skies) {
      const top = Math.max(0, s.top - scrollY), bottom = Math.min(height, s.bottom - scrollY);
      const area = (bottom - top) * (s.right - s.left);
      if (bottom > top && area > most) { most = area; best = { left: s.left, right: s.right, top, bottom, away: s.away }; }
    }
    if (best?.away) return { away: true, x: width * (0.5 + 0.3 * Math.sin(time * 0.0002)), y: -170, rx: width * 0.4, ry: 30 };
    const { left, right, top, bottom } = most > 24000 ? best : { left: 0, right: width, top: 0, bottom: height };
    const [rx, ry] = [(right - left) / 2, (bottom - top) / 2];
    const middle = { x: left + rx, y: top + ry };
    // Der Falke kreist und schneidet alle paar Sekunden durch den Schwarm, erst das gibt die Wellen.
    falcon.x = middle.x + rx * 1.1 * Math.cos(time * 0.00061);
    falcon.y = middle.y + ry * 1.1 * Math.sin(time * 0.00097);
    return {
      x: middle.x + rx * 0.42 * Math.sin(time * 0.00031), y: middle.y + ry * 0.34 * Math.sin(time * 0.00047 + 1),
      rx: Math.max(90, rx * 0.62), ry: Math.max(70, ry * 0.5),
    };
  }

  function world(now) {
    seats.scroll = scrollY;
    const calm = blocks.filter((b) => b.bottom > scrollY && b.top < scrollY + height).map((b) => ({ ...b, top: b.top - scrollY, bottom: b.bottom - scrollY }));
    const to = home(now);
    // Auf dem Weg aus dem Bild dürfen sie auch hinter Texten durch, sonst kämen sie nie weg.
    return { width, height, rules, seats, text: calm, calm: to.away ? [] : calm, home: to, threats: now < pointer.until ? [pointer, falcon] : [falcon] };
  }
  const strings = () => groups.filter((g) => g.string && g.box.top > scrollY - 20 && g.box.top < scrollY + height + 20);
  // Wer landet oder abhebt, zupft an der Saite. Die Sitzenden schwingen mit.
  function swingAll() {
    const near = strings();
    for (let i = 0; i < flock.count; i += 1) {
      if (sat[i] === flock.sits[i]) continue;
      sat[i] = flock.sits[i];
      const g = near.find(({ box }) => flock.x[i] > box.left && flock.x[i] < box.right && Math.abs(flock.y[i] + scrollY - box.top) < 14);
      if (g) pluck(g.string, flock.x[i] - g.box.left, 0.35);
    }
    for (const g of groups) {
      if (!g.string?.moving) continue;
      swing(g.string);
      for (let p = g.from; p < g.to; p += 1) seats.y[p] = g.box.top + heightAt(g.string, seats.x[p] - g.box.left);
      g.el.classList.toggle("swings", g.string.moving);
    }
  }
  function openSeats() {
    seats.open = groups.flatMap((g) => (g.bottom > scrollY && g.top < scrollY + height
      ? Array.from({ length: g.to - g.from }, (_, i) => g.from + i).filter((p) => !seats.taken[p]) : []));
  }

  function paint({ text: calm, home: { away } }) {
    const gone = away && paused(); // im Standbild können sie nicht wegfliegen, also gleich weglassen
    const { count, x, y, vx, vy, depth, roll, place, sits, frame } = flock;
    ctx.clearRect(0, 0, width, height);
    // Viele kleine Pfade zeichnet der Browser deutlich schneller als wenige riesige.
    const paths = FAINT.map(() => new Path2D()), birds = FAINT.map(() => 0);
    const flush = (level) => { ctx.globalAlpha = FAINT[level]; ctx.fill(paths[level]); paths[level] = new Path2D(); birds[level] = 0; };
    const sitting = new Path2D(), tails = new Path2D(), seeds = new Path2D();
    for (let i = 0; i < count; i += 1) {
      const px = x[i], py = y[i];
      if (px < -12 || px > width + 12 || py < -12 || py > height + 12) continue;
      if (sits[i]) {
        const r = seats.round[place[i]];
        if (r) { seeds.moveTo(px + r, py); seeds.arc(px, py, r, 0, 7); }
        else {
          const way = i % 3 ? 1 : -1; // nicht alle schauen in dieselbe Richtung
          sitting.moveTo(px + 0.9 * way, py - 5.6); sitting.lineTo(px - 0.5 * way, py - 2.4);
          tails.moveTo(px - 0.5 * way, py - 2.4); tails.lineTo(px - 2.6 * way, py + 2.2);
        }
        continue;
      }
      if (gone) continue;
      const speed = Math.hypot(vx[i], vy[i]) || 1, ux = vx[i] / speed, uy = vy[i] / speed;
      const size = 1.7 + 3.4 * depth[i];
      const wing = size * (0.95 + 0.4 * Math.sin(frame * (0.42 - 0.12 * depth[i]) + i));
      let level = Math.max(1, Math.min(3, Math.floor(1.2 + 1.6 * depth[i] + 5 * roll[i])));
      if (place[i] < 0 && calm.some((b) => px > b.left && px < b.right && py > b.top && py < b.bottom)) level = 0;
      // Schnabel, Flügelspitze, Schwanz, Flügelspitze
      const path = paths[level], bx = px - ux * size * 0.35, by = py - uy * size * 0.35;
      path.moveTo(px + ux * size * 0.8, py + uy * size * 0.8);
      path.lineTo(bx - uy * wing, by + ux * wing);
      path.lineTo(px - ux * size * 0.12, py - uy * size * 0.12);
      path.lineTo(bx + uy * wing, by - ux * wing);
      path.closePath();
      if ((birds[level] += 1) === 48) flush(level);
    }
    FAINT.forEach((_, level) => flush(level));
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1;
    for (const { string, box } of groups) {
      if (!string?.moving || box.top < scrollY - 20 || box.top > scrollY + height + 20) continue;
      ctx.beginPath();
      string.y.forEach((y, i) => ctx.lineTo(Math.min(box.right, box.left + i * GRID), box.top - scrollY + 0.5 + y));
      ctx.stroke();
    }
    ctx.lineCap = "round";
    ctx.globalAlpha = 1;
    ctx.fill(seeds);
    ctx.lineWidth = 3.4;
    ctx.stroke(sitting);
    ctx.lineWidth = 1.3;
    ctx.stroke(tails);
  }

  function look() {
    ctx.strokeStyle = ctx.fillStyle = getComputedStyle(canvas).color;
    waiting = waiting || (paused() && flock.frame < 200 ? 200 : 0);
    wake();
  }
  function wake() {
    if (!asked) { last = performance.now(); asked = requestAnimationFrame(tick); }
  }
  function tick(now) {
    asked = 0;
    const w = world(now), moved = scrollY - (tick.scroll ?? scrollY);
    tick.scroll = scrollY;
    if (paused()) {
      // Standbild: in kleinen Häppchen vorrechnen, dann alle sichtbaren Plätze ohne Anflug besetzen.
      const until = performance.now() + 10;
      while (waiting && performance.now() < until) { step(flock, { ...w, threats: [falcon] }); waiting -= 1; }
      for (let i = 0; i < flock.count; i += 1) if (flock.sits[i]) flock.y[i] = seats.y[flock.place[i]] - scrollY;
      if (waiting) wake();
      else { openSeats(); land(flock, seats, height, seats.open.length * 3, true); }
      return paint(w);
    }
    // Beim Scrollen ziehen nahe Vögel schneller vorbei als ferne.
    const shift = Math.max(-height / 2, Math.min(height / 2, moved));
    if (shift) for (let i = 0; i < flock.count; i += 1) if (flock.place[i] < 0) flock.y[i] -= shift * (0.12 + 0.4 * flock.depth[i]);
    spare = Math.min(spare + now - last, 2 * FRAME);
    last = now;
    const due = spare > FRAME - 2;
    while (spare > FRAME - 2) {
      spare -= FRAME;
      if (flock.frame % 12 === 0) openSeats();
      land(flock, seats, height, Math.ceil(seats.open.length / 45));
      step(flock, w);
      swingAll();
    }
    if (due || shift) paint(w);
    asked = requestAnimationFrame(tick);
  }

  // Fährt der Zeiger über eine Saite, schwingt sie. Am Handy reicht Antippen.
  function strum({ type, clientX: x, clientY: y }) {
    if (paused()) return;
    for (const g of strings()) {
      const line = g.box.top - scrollY, inside = x > g.box.left && x < g.box.right;
      if (!inside) continue;
      if (type === "pointerdown" ? Math.abs(y - line) < 22 : (pointer.y - line) * (y - line) < 0 && performance.now() < pointer.until) {
        pluck(g.string, x - g.box.left, Math.max(-5, Math.min(5, type === "pointerdown" ? 4 : (y - pointer.y) * 0.35 + Math.sign(y - pointer.y) * 1.5)));
      }
    }
  }
  const watch = (event) => { strum(event); Object.assign(pointer, { x: event.clientX, y: event.clientY, until: performance.now() + (event.pointerType === "mouse" ? 1600 : 700) }); };
  addEventListener("pointermove", watch, { passive: true });
  addEventListener("pointerdown", watch, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { pointer.until = 0; });
  for (const button of all("rule")) {
    button.addEventListener("click", () => {
      rules[button.dataset.rule] = !rules[button.dataset.rule];
      button.setAttribute("aria-checked", String(rules[button.dataset.rule]));
    });
    button.disabled = false;
  }
  measure();
  new ResizeObserver(measure).observe(document.body);
  addEventListener("resize", measure);
  addEventListener("scroll", () => { if (paused()) wake(); }, { passive: true });
  addEventListener("themechange", () => { look(); if (paused()) paint(world(0)); });
  addEventListener("pausechange", wake);
  addEventListener("perches", () => { if (flock) { findSeats(); look(); } });
}
