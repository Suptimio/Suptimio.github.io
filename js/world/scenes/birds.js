import { createSwarm, fillSwarm, stepSwarm } from "../swarm.js";

// Der Schwarm am Himmel. Ist es ruhig, setzen sich Vögel auf die Buchstaben und die Oberleitung. Zug, Blitz, Beben und Zeiger scheuchen sie auf.
export default function birds(world) {
  const { width, random, ink, s, weather, emit, noise } = world, bottom = world.level.himmel.bottom, count = width < 700 ? 90 : 190;
  const swarm = createSwarm(count, { x: width * 0.72, y: Math.min(bottom * 0.4, world.view.top + 300), spread: 420, slow: 1.7, fast: 3.3, room: 23, random });
  const { x, y, vx, vy, size, busy } = swarm, place = new Int32Array(count).fill(-1), sits = new Uint8Array(count), rest = new Float32Array(count), flap = Float32Array.from(size, () => random() * 6);
  const seats = [...letters(world), ...world.perches].map((p) => ({ ...p, taken: false }));
  let shock = 0, told = 0;
  const leave = (i) => { if (place[i] >= 0) seats[place[i]].taken = false; place[i] = -1; busy[i] = sits[i] = 0; };
  const startle = (i, power) => { leave(i); vx[i] = (random() - 0.5) * 5 * power; vy[i] = -(1.5 + 2.5 * random()) * power; rest[i] = 160 + 260 * random(); };
  world.on("vogel", () => { shock = 1; });

  return {
    top: 0, bottom,
    step(dt) {
      const { view } = world;
      if (shock) { for (let i = 0; i < count; i += 1) startle(i, 1.2); shock = 0; }
      const seen = (p) => p.y > view.top - 20 && p.y < view.bottom;
      // Alle paar Bilder sucht sich ein müder Vogel in der Nähe einen Platz.
      for (let n = 0; n < 3; n += 1) {
        const i = Math.floor(random() * count), at = Math.floor(random() * seats.length), seat = seats[at];
        if (!seat || seat.taken || !seen(seat) || busy[i] || rest[i] > 0 || Math.hypot(x[i] - seat.x, y[i] - seat.y) > 420) continue;
        if (world.scare.some((t) => Math.hypot(t.x - seat.x, t.y - seat.y) < t.reach)) continue;
        seat.taken = true; place[i] = at; busy[i] = 1;
      }
      let up = 0;
      for (let i = 0; i < count; i += 1) {
        rest[i] -= dt; flap[i] += (0.32 + 0.12 * (1 - size[i])) * dt;
        if (place[i] < 0) continue;
        const seat = seats[place[i]], dx = seat.x - x[i], dy = seat.y - y[i], d = Math.hypot(dx, dy);
        if (!seen(seat) || random() < 0.0004 * dt) { startle(i, 0.6); continue; }
        if (world.scare.some((t) => Math.hypot(t.x - x[i], t.y - y[i]) < t.reach * 0.75)) { startle(i, 1); up += 1; continue; }
        if (d < 2.5) { x[i] = seat.x; y[i] = seat.y; vx[i] = vy[i] = 0; sits[i] = 1; continue; }
        const speed = Math.min(5, 0.7 + d * 0.05) / d;
        vx[i] += (dx * speed - vx[i]) * 0.12 * dt; vy[i] += (dy * speed - vy[i]) * 0.12 * dt;
        x[i] += vx[i] * dt; y[i] += vy[i] * dt;
      }
      told -= dt;
      if (up > 6 && told < 0) { told = 700; emit("vogel", world.pointer ? undefined : "zug"); }
      const t = weather.time / 330;
      stepSwarm(swarm, {
        dt, wind: weather.gust, scare: world.scare, calm: world.flats,
        home: { x: width * (0.62 + 0.55 * noise(t, 4)), y: Math.min(bottom - 330 * s, view.top + view.height * (0.36 + 0.5 * noise(t, 9))), rx: width * 0.3, ry: view.height * 0.24 },
      });
    },
    draw(ctx) {
      ctx.fillStyle = ink.bird;
      fillSwarm(ctx, swarm, (i) => {
        if (!world.shown(y[i], y[i], 40)) return;
        const r = (3.4 + 3.6 * size[i]) * Math.max(0.8, s);
        if (sits[i]) {
          const way = i % 2 ? 1 : -1, px = x[i], py = y[i] - r * 0.95;
          ctx.moveTo(px + r * 0.62, py); ctx.ellipse(px, py, r * 0.62, r * 0.95, way * 0.35, 0, 7);
          ctx.moveTo(px + way * r * 0.45 + r * 0.42, py - r * 0.95); ctx.arc(px + way * r * 0.45, py - r * 0.95, r * 0.42, 0, 7);
          ctx.moveTo(px + way * r * 0.8, py - r * 1.12); ctx.lineTo(px + way * r * 1.25, py - r * 0.88); ctx.lineTo(px + way * r * 0.75, py - r * 0.74);
          ctx.moveTo(px - way * r * 0.2, py + r * 0.4); ctx.lineTo(px - way * r * 0.95, py + r * 1.35); ctx.lineTo(px + way * r * 0.25, py + r * 0.8);
          return;
        }
        const v = Math.hypot(vx[i], vy[i]) || 1, c = vx[i] / v, d = vy[i] / v, beat = Math.sin(flap[i] * 2) * 0.75, at = (a, b) => [x[i] + (c * a - d * b) * r, y[i] + (d * a + c * b) * r];
        ctx.moveTo(...at(1.5, 0)); ctx.lineTo(...at(0.2, 0.3)); ctx.lineTo(...at(-0.7, 1.9 * beat + 0.5)); ctx.lineTo(...at(-0.55, 0.15)); ctx.lineTo(...at(-1.5, 0)); ctx.lineTo(...at(-0.5, -0.2)); ctx.lineTo(...at(-0.9, -1.9 * beat - 0.3)); ctx.lineTo(...at(0.35, -0.3)); ctx.closePath();
      });
    },
  };
}

// Sitzplätze auf dem Namen: jeden Buchstaben unsichtbar nachzeichnen und ablesen, wo seine Oberkante liegt.
function letters(world) {
  const pen = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  return world.all("perch").flatMap((word) => {
    const style = getComputedStyle(word), range = document.createRange();
    range.selectNodeContents(word);
    const line = range.getBoundingClientRect(), wide = Math.ceil(line.width), high = Math.ceil(line.height);
    if (!wide) return [];
    Object.assign(pen.canvas, { width: wide, height: high });
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    pen.letterSpacing = style.letterSpacing;
    const { width, fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText(word.textContent);
    pen.scale(line.width / width, 1);
    pen.fillText(word.textContent, 0, (line.height - up - down) / 2 + up);
    const { data } = pen.getImageData(0, 0, wide, high), found = [];
    for (let x = 6; x < wide - 4; x += 13) {
      let y = 0;
      while (y < high && data[(y * wide + x) * 4 + 3] < 128) y += 1;
      if (y < high * 0.6) found.push({ x: line.left + x, y: line.top + scrollY + y + 1 });
    }
    return found;
  });
}
