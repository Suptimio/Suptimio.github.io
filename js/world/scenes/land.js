import { createTrain } from "../train.js";

// Die Oberfläche: Hügel, Stadt, Windräder und die Brücke mit dem Zug. Wind macht Strom, vom Strom leben Zug und Licht.
export default function land(world, box) {
  const { width, noise, random, ink, s, weather, emit, ground } = world, { top, height } = box;
  const hill = (base, high, wide, seed) => (x) => top + height * base - high * s * (noise(x / wide / s, seed) * 1.5 + 0.35 * noise(x / (wide * 0.3) / s, seed + 4));
  const hills = [hill(0.52, 130, 420, 1.5), hill(0.66, 110, 330, 8.2), hill(0.84, 70, 380, 15.7)];
  const deck = top + height * 0.735, wire = deck - 62 * s, span = 118 * s;

  // Stadt auf dem zweiten Hügel: Häuser verschieden breit und hoch, zur Mitte hin höher.
  const homes = [], city = { left: width * 0.6, right: width * (width < 700 ? 1.02 : 0.97) };
  for (let layer = 0; layer < 2; layer += 1) {
    for (let x = city.left + layer * 14 * s; x < city.right;) {
      const w = (22 + 30 * random()) * s, mid = 1 - Math.abs((x - city.left) / (city.right - city.left) - 0.5) * 1.7;
      const h = (34 + 130 * mid * (0.45 + 0.55 * random()) - layer * 24) * s, base = Math.max(hills[1](x), hills[1](x + w)) + 14 * s;
      const windows = [];
      for (let wy = base - h + 9 * s; wy < base - 16 * s; wy += 11 * s) for (let wx = x + 6 * s; wx < x + w - 8 * s; wx += 9 * s) windows.push({ x: wx, y: wy, at: random() });
      homes.push({ x, w, h, top: base - h, base, layer, windows, mast: random() < 0.22 });
      x += w + (random() < 0.25 ? 10 * s : 1);
    }
  }
  const mills = (width < 700 ? [0.14, 0.4] : [0.09, 0.27, 0.41, 0.53]).map((at, i) => {
    const x = width * at, tall = (205 + 40 * ((i * 7) % 3)) * s;
    return { x, y: hills[1](x) + 8 * s - tall, foot: hills[1](x) + 12 * s, r: (68 + 9 * (i % 2)) * s, turn: random() * 6 };
  });
  const train = createTrain({ width, s: s * 1.08, wagons: 6, random, pause: 200, start: 0.62, onPass: () => emit("zug") });
  // Auf der Oberleitung ist Platz für Vögel.
  const wireAt = (x) => { const t = (x % span) / span; return wire + 13 * s * 4 * t * (1 - t); };
  for (let x = 12; x < width; x += 11) world.perches.push({ x, y: wireAt(x) });
  let lights = 1;

  return {
    top: top - 40, bottom: box.bottom + 60, always: true,
    paint(ctx) {
      // Nur bis zur Erdkante, darunter liegt schon die erste Schicht.
      ctx.beginPath(); ctx.moveTo(0, top - 300 * s);
      for (let x = 0; x <= width + 12; x += 12) ctx.lineTo(x, ground(x) + 2);
      ctx.lineTo(width + 12, top - 300 * s); ctx.clip();
      const fill = (line, color) => {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(0, box.bottom + 80);
        for (let x = 0; x <= width + 10; x += 10) ctx.lineTo(x, line(x));
        ctx.lineTo(width + 10, box.bottom + 80); ctx.fill();
      };
      fill(hills[0], ink["hill-1"]);
      for (const h of homes.filter((h) => h.layer === 0)) house(ctx, h, ink["city-1"]);
      for (const h of homes.filter((h) => h.layer === 1)) house(ctx, h, ink["city-2"]);
      fill(hills[1], ink["hill-2"]);
      ctx.fillStyle = ink.mill;
      for (const m of mills) {
        ctx.beginPath(); ctx.moveTo(m.x - 1.8 * s, m.y); ctx.lineTo(m.x + 1.8 * s, m.y); ctx.lineTo(m.x + 4.4 * s, m.foot); ctx.lineTo(m.x - 4.4 * s, m.foot); ctx.fill();
      }
      fill(hills[2], ink["hill-3"]);
      // Brücke: ein Band, aus dem Bögen geschnitten sind.
      ctx.fillStyle = ink.bridge;
      ctx.beginPath();
      ctx.rect(-10, deck, width + 20, box.bottom + 60 - deck);
      for (let x = -span * 0.5; x < width + span; x += span) {
        const r = span * 0.41, y = deck + 13 * s + r;
        ctx.moveTo(x - r, box.bottom + 70); ctx.lineTo(x - r, y); ctx.arc(x, y, r, Math.PI, 0); ctx.lineTo(x + r, box.bottom + 70); ctx.closePath();
      }
      ctx.fill("evenodd");
      ctx.fillStyle = ink["bridge-2"];
      ctx.fillRect(-10, deck, width + 20, 4 * s);
      ctx.strokeStyle = ink.bridge; ctx.lineWidth = 2 * s;
      ctx.beginPath();
      for (let x = 0; x < width + span; x += span) { ctx.moveTo(x, deck); ctx.lineTo(x, wire - 10 * s); ctx.moveTo(x - 9 * s, wire); ctx.lineTo(x + 9 * s, wire); }
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, wireAt(0));
      for (let x = 0; x <= width + 6; x += 6) ctx.lineTo(x, wireAt(x));
      ctx.stroke();
    },
    step(dt) {
      const { power, wind } = weather;
      for (const m of mills) m.turn += 0.05 * wind * dt;
      train.step(dt, power);
      if (train.front() > 0 && train.front() < width && train.speed > 2 * s) world.scare.push({ x: train.front(), y: deck - 30 * s, reach: 130 * s, force: 1.2 });
      lights += ((power > 0.12 ? 1 : 0) - lights) * 0.12 * dt;
    },
    draw(ctx) {
      if (!world.shown(top - 260 * s, box.bottom + 60)) return;
      // Fenster: nachts brennt in mehr Zimmern Licht. Fällt der Strom aus, gehen sie nacheinander aus.
      const awake = world.dark() ? 0.72 : 0.4;
      ctx.fillStyle = ink.pane; ctx.beginPath();
      for (const h of homes) for (const w of h.windows) if (w.at > awake * lights) ctx.rect(w.x, w.y, 4.5 * s, 5.5 * s);
      ctx.fill();
      ctx.fillStyle = ink.lit; ctx.beginPath();
      for (const h of homes) for (const w of h.windows) if (w.at <= awake * lights) ctx.rect(w.x, w.y, 4.5 * s, 5.5 * s);
      ctx.fill();
      ctx.fillStyle = ink.mill;
      for (const m of mills) {
        ctx.beginPath(); ctx.arc(m.x, m.y, 4.4 * s, 0, 7); ctx.fill();
        for (let k = 0; k < 3; k += 1) {
          const a = m.turn + k * 2.0944, c = Math.cos(a), d = Math.sin(a);
          const at = (u, v) => [m.x + (c * u - d * v) * m.r, m.y + (d * u + c * v) * m.r];
          ctx.beginPath(); ctx.moveTo(...at(0, -0.02)); ctx.quadraticCurveTo(...at(0.25, -0.11), ...at(1, 0)); ctx.lineTo(...at(0, 0.035)); ctx.fill();
        }
      }
      train.draw(ctx, deck + 1 * s, { body: ink.train, trim: ink["train-2"], glass: ink.pane, lit: ink["train-lit"], wheel: ink.bridge, power: lights });
    },
    poke(x, y) {
      if (mills.some((m) => Math.hypot(x - m.x, y - m.y) < m.r * 1.2)) { emit("wind"); return true; }
      if (y > deck - 50 * s && y < deck + 10) { emit("strom"); return true; }
      if (homes.some((h) => x > h.x && x < h.x + h.w && y > h.top && y < h.base)) { emit(weather.dark > 0 ? "licht" : "ausfall"); return true; }
      return false;
    },
  };
  function house(ctx, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(h.x, h.top, h.w, h.base - h.top + 90 * s);
    if (h.mast) ctx.fillRect(h.x + h.w / 2 - 1, h.top - 20 * s, 2, 20 * s);
  }
}
land.scene = "land";
