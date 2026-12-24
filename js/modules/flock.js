import { dots, RADIUS } from "../lib/dots.js";
import { createSwarm, stepSwarm } from "../lib/swarm.js";
import { paused } from "./pause.js";

// Der Schwarm. Jeder Punkt gehört zu einem Baustein eines Projekts. Oben fliegen alle frei herum,
// kommt der Plan ihres Projekts ins Bild, landen sie dort. Scrollt man zurück, fliegen sie wieder los.
const FREE = 0, LANDING = 1, HOME = 2;
const MARGIN = 400; // so viel malt die Leinwand über den Bildschirm hinaus, damit beim Scrollen nichts fehlt

export default function flock(canvas) {
  const ctx = canvas.getContext("2d"), air = document.querySelector("[data-air]"), calmBlocks = [...document.querySelectorAll("[data-calm]")];
  const lines = [...document.querySelectorAll("[data-system]")].map((el) => ({ id: el.dataset.system, el, home: false }));
  const piles = [];
  let count = 0;
  for (const line of lines) {
    line.from = count;
    for (const svg of line.el.querySelectorAll(".pile")) {
      const size = Number(svg.dataset.count);
      piles.push({ svg, line, module: svg.parentElement.dataset.module, up: !!svg.closest(".line-main"), from: count, to: count += size });
    }
    line.to = count;
  }

  const hx = new Float32Array(count), hy = new Float32Array(count), delay = new Float32Array(count), mode = new Uint8Array(count);
  const pointer = { x: 0, y: 0, screenY: 0, on: false };
  let swarm, width, height, page, top = -1, home, calm, scale = 1, dirty = true, running = false, last = 0;
  const near = (line, y0, y1) => line.bottom > y0 && line.top < y1;

  // Wo alles liegt, in Koordinaten der ganzen Seite
  function measure() {
    const sy = scrollY, ratio = Math.min(devicePixelRatio, 2), box = air.getBoundingClientRect();
    width = document.documentElement.clientWidth;
    page = document.body.offsetHeight;
    height = Math.min(page, innerHeight + 2 * MARGIN);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.height = `${height}px`;
    home = { x: box.x + box.width / 2, y: box.y + sy + box.height / 2, rx: box.width * 0.42, ry: box.height * 0.45 };
    calm = calmBlocks.map((el) => { const r = el.getBoundingClientRect(); return { left: r.left - 12, right: r.right + 12, top: r.top + sy - 8, bottom: r.bottom + sy + 8 }; });
    for (const line of lines) {
      const r = line.el.querySelector(".net").getBoundingClientRect();
      line.top = r.top + sy;
      line.bottom = r.bottom + sy;
    }
    for (const { svg, up, from, to } of piles) {
      const r = svg.getBoundingClientRect();
      scale = r.width / svg.viewBox.baseVal.width;
      dots(to - from, up).forEach((p, i) => { hx[from + i] = r.left + p.x * scale; hy[from + i] = r.top + sy + p.y * scale; });
    }
    // Auf kleinem Raum fliegen sie dichter zusammen.
    const room = Math.max(6, Math.min(24, Math.sqrt((box.width * box.height * 0.6) / count)));
    const pace = Math.max(0.55, Math.min(1, box.width / 560)); // im schmalen Fenster langsamer, sonst schießen sie über den Rand
    if (swarm) Object.assign(swarm, { room, slow: 1.1 * pace, fast: 2.6 * pace });
    else swarm = createSwarm(count, { x: home.x, y: home.y, spread: Math.min(box.width, 900), slow: 1.1 * pace, fast: 2.6 * pace, room, random: Math.random });
    // Steht die Bewegung von Anfang an still, soll trotzdem ein Schwarm zu sehen sein und kein Gewimmel.
    if (!swarm.frame && paused()) for (let i = 0; i < 120; i += 1) stepSwarm(swarm, { dt: 1, home, calm, scare: [] });
    for (let i = 0; i < count; i += 1) if (mode[i] === HOME) { swarm.x[i] = hx[i]; swarm.y[i] = hy[i]; }
    top = -1;
    wake();
  }

  function land(line, sy) {
    line.home = true;
    const instant = paused() || line.bottom < sy;
    for (const { from, to, line: owner } of piles) {
      if (owner !== line) continue;
      for (let i = from; i < to; i += 1) {
        swarm.busy[i] = 1;
        swarm.fade[i] = 0;
        if (instant) { mode[i] = HOME; swarm.x[i] = hx[i]; swarm.y[i] = hy[i]; swarm.vx[i] = 0; swarm.vy[i] = 0; continue; }
        mode[i] = LANDING;
        delay[i] = ((hx[i] / width) * 26) + Math.random() * 16;
        // Wer noch weit oben fliegt, kommt vom oberen Rand herein.
        if (swarm.y[i] < sy - 60) {
          swarm.x[i] = hx[i] * 0.5 + width * (0.1 + Math.random() * 0.55);
          swarm.y[i] = sy - 20 - Math.random() * innerHeight * 0.4;
          swarm.vx[i] = 0; swarm.vy[i] = 8;
        }
      }
    }
  }

  function leave(line) {
    line.home = false;
    for (let i = line.from; i < line.to; i += 1) {
      mode[i] = FREE;
      swarm.busy[i] = 0;
      // Von rechts herein, dort steht kein Text im Weg.
      swarm.x[i] = width + 10 + Math.random() * 300;
      swarm.y[i] = home.y + (Math.random() - 0.5) * home.ry * 1.6;
      swarm.vx[i] = -2; swarm.vy[i] = 0;
    }
  }

  // Zum Platz fliegen und dort sanft bremsen, oder als Feder um den Platz schwingen
  function settle(line, dt) {
    const { x, y, vx, vy } = swarm;
    let moving = false;
    for (let i = line.from; i < line.to; i += 1) {
      if (mode[i] === LANDING) {
        moving = true;
        if ((delay[i] -= dt) > 0) continue;
        const dx = hx[i] - x[i], dy = hy[i] - y[i], d = Math.hypot(dx, dy) || 1, speed = Math.min(30, d * 0.13);
        vx[i] += ((dx / d) * speed - vx[i]) * 0.2 * dt; vy[i] += ((dy / d) * speed - vy[i]) * 0.2 * dt;
        x[i] += vx[i] * dt; y[i] += vy[i] * dt;
        if (d < 0.8) mode[i] = HOME;
        continue;
      }
      const px = x[i] - pointer.x, py = y[i] - pointer.y, d = Math.hypot(px, py) || 1;
      if (pointer.on && d < 64) { const push = (1 - d / 64) * 3.2 * dt; vx[i] += (px / d) * push; vy[i] += (py / d) * push; }
      const dx = hx[i] - x[i], dy = hy[i] - y[i];
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(vx[i]) + Math.abs(vy[i]) < 0.12) { x[i] = hx[i]; y[i] = hy[i]; vx[i] = 0; vy[i] = 0; continue; }
      vx[i] = (vx[i] + dx * 0.07 * dt) * 0.84 ** dt; vy[i] = (vy[i] + dy * 0.07 * dt) * 0.84 ** dt;
      x[i] += vx[i] * dt; y[i] += vy[i] * dt;
      moving = true;
    }
    return moving;
  }

  function draw() {
    const style = getComputedStyle(canvas), k = canvas.width / width;
    ctx.setTransform(k, 0, 0, k, 0, -top * k);
    ctx.clearRect(0, top, width, height);
    for (const line of lines) {
      ctx.fillStyle = style.getPropertyValue(`--${line.id}`);
      // Vor Text werden sie blass. Vier Stufen reichen, so bleibt es bei vier Füllungen.
      for (let level = 0; level < (line.home ? 1 : 4); level += 1) {
        ctx.globalAlpha = 1 - level * 0.29;
        ctx.beginPath();
        for (let i = line.from; i < line.to; i += 1) {
          const x = swarm.x[i], y = swarm.y[i], r = (mode[i] === FREE ? Math.min(2.2, swarm.room * 0.22) : RADIUS * scale);
          if (y < top || y > top + height || (!line.home && Math.round(swarm.fade[i] * 3) !== level)) continue;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, 7);
        }
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    const dt = Math.min(2, (now - last) / 16.7) || 1, sy = scrollY, end = sy + innerHeight;
    last = now;
    pointer.y = pointer.screenY + sy;
    for (const line of lines) {
      if (!line.home && line.top < sy + innerHeight * 0.72) land(line, sy);
      else if (line.home && line.top > end + 80) leave(line);
    }
    let moving = false;
    if (!paused() && sy < home.y + home.ry + 200 && lines.some((l) => !l.home)) {
      stepSwarm(swarm, { dt, home, calm, scare: pointer.on ? [{ x: pointer.x, y: pointer.y, reach: 130, force: 1.1 }] : [] });
      moving = true;
    }
    if (!paused()) for (const line of lines) if (line.home && near(line, sy - MARGIN, end + MARGIN) && settle(line, dt)) moving = true;

    const fits = top >= 0 && top <= sy && top + height >= Math.min(end, page);
    if (!fits || Math.abs(top - (sy - MARGIN)) > MARGIN * 0.8) {
      top = Math.max(0, Math.min(page - height, Math.round(sy - MARGIN)));
      canvas.style.transform = `translateY(${top}px)`;
      dirty = true;
    }
    if (moving || dirty) draw();
    dirty = false;
    if (moving) requestAnimationFrame(frame);
    else running = false;
  }
  // Steht alles still, wird auch nicht gerechnet.
  function wake() {
    dirty = true;
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    Object.assign(pointer, { x: e.clientX, screenY: e.clientY, on: true });
    if (lines.some((l) => l.home && near(l, e.clientY + scrollY - 80, e.clientY + scrollY + 80))) wake();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { pointer.on = false; });
  addEventListener("scroll", wake, { passive: true });
  for (const event of ["themechange", "pausechange"]) addEventListener(event, wake);
  addEventListener("trainstop", ({ detail }) => {
    const pile = piles.find((p) => p.line.id === detail.system && p.module === detail.module);
    if (paused()) return;
    for (let i = pile.from; i < pile.to; i += 1) if (mode[i] === HOME) { swarm.vy[i] -= 2 + Math.random() * 5; swarm.vx[i] += (Math.random() - 0.5) * 4; }
    wake();
  });
  // Auch die Stationen beobachten: Lädt die Schrift nach, verschieben sie sich, ohne dass die Seite höher wird.
  const observer = new ResizeObserver(measure);
  for (const el of [document.body, ...document.querySelectorAll(".net li")]) observer.observe(el);
  measure();
}
