// Ein Schwarm ohne Anführer (Regeln: Craig Reynolds, 1987). Jeder Vogel achtet nur auf seine sieben nächsten Nachbarn.
// Alles liegt in flachen Zahlenfeldern statt in Objekten, sonst wären zweitausend Vögel zu langsam.
export const NEAR = 7;
const CELL = 44;       // Kantenlänge einer Suchzelle: Nachbarn stehen in der eigenen oder in einer der acht drum herum
const MARGIN = 220;    // so weit dürfen Vögel über den Rand hinaus
const [SLOW, FAST] = [1.7, 3.5];

export function createFlock(count, width, height, random = Math.random) {
  const floats = () => new Float32Array(count);
  const flock = {
    count, frame: 0, random,
    x: floats(), y: floats(), vx: floats(), vy: floats(),
    depth: floats(),                        // 0 weit weg, 1 nah
    roll: floats(),                         // wie stark er gerade in der Kurve liegt
    rest: new Int16Array(count),            // so viele Schritte will er noch nicht landen
    place: new Int32Array(count).fill(-1),  // sein Platz, -1 heißt: er fliegt
    sits: new Uint8Array(count),
    near: new Int32Array(count * NEAR).fill(-1),
    next: new Int32Array(count),
  };
  for (let i = 0; i < count; i += 1) {
    const way = random() * 2 * Math.PI, far = Math.sqrt(random());
    flock.x[i] = width * (0.5 + 0.3 * far * Math.cos(way));
    flock.y[i] = height * (0.4 + 0.25 * far * Math.sin(way));
    flock.vx[i] = 2 + random();
    flock.vy[i] = random() - 0.5;
    flock.depth[i] = random();
  }
  return flock;
}

// Alle fliegenden Vögel in Zellen einsortieren und reihum für ein Viertel die Nachbarn neu suchen.
function findNear(flock, width, height) {
  const { count, x, y, depth, place, near, next, frame } = flock;
  const columns = Math.ceil((width + 2 * MARGIN) / CELL) + 1, rows = Math.ceil((height + 2 * MARGIN) / CELL) + 1;
  const first = flock.first?.length === columns * rows ? flock.first.fill(-1) : (flock.first = new Int32Array(columns * rows).fill(-1));
  const column = (v) => Math.max(0, Math.min(columns - 1, Math.floor((v + MARGIN) / CELL)));
  const row = (v) => Math.max(0, Math.min(rows - 1, Math.floor((v + MARGIN) / CELL)));
  for (let i = 0; i < count; i += 1) {
    if (place[i] >= 0) continue;
    const cell = row(y[i]) * columns + column(x[i]);
    next[i] = first[cell];
    first[cell] = i;
  }
  const best = new Float32Array(NEAR);
  for (let i = frame % 4; i < count; i += 4) {
    if (place[i] >= 0) continue;
    let found = 0;
    const at = i * NEAR, cx = column(x[i]), cy = row(y[i]);
    for (let r = Math.max(0, cy - 1); r <= Math.min(rows - 1, cy + 1); r += 1) {
      for (let c = Math.max(0, cx - 1); c <= Math.min(columns - 1, cx + 1); c += 1) {
        for (let o = first[r * columns + c]; o >= 0; o = next[o]) {
          if (o === i) continue;
          const d = (x[o] - x[i]) ** 2 + (y[o] - y[i]) ** 2 + ((depth[o] - depth[i]) * 46) ** 2;
          if (found === NEAR && d >= best[NEAR - 1]) continue;
          let slot = found < NEAR ? found++ : NEAR - 1;
          for (; slot > 0 && best[slot - 1] > d; slot -= 1) { best[slot] = best[slot - 1]; near[at + slot] = near[at + slot - 1]; }
          best[slot] = d;
          near[at + slot] = o;
        }
      }
    }
    near.fill(-1, at + found, at + NEAR);
  }
}

// Ein Zeitschritt. world: { width, height, rules, home, threats, calm, seats }
// home: wo der Himmel frei ist, mit away liegt er über dem Bild. threats: Falken. calm: Textblöcke, um die sie herumfliegen. seats: Plätze zum Landen.
export function step(flock, world) {
  const { count, x, y, vx, vy, depth, roll, rest, place, sits, near } = flock;
  const { width, height, rules, home, threats, calm, seats } = world;
  flock.frame += 1;
  findNear(flock, width, height);
  for (let i = 0; i < count; i += 1) {
    if (rest[i] > 0) rest[i] -= 1;
    let ax = 0, ay = 0, scared = false;
    for (const t of threats) {
      const dx = x[i] - t.x, dy = y[i] - t.y, d = Math.hypot(dx, dy) || 1;
      if (d > t.reach) continue;
      const push = (1 - d / t.reach) * t.force;
      ax += (dx / d) * push; ay += (dy / d) * push;
      scared = scared || (t.startles && d < t.reach * 0.6);
    }
    const p = place[i];
    if (p >= 0) {
      if (scared) {
        leave(flock, seats, i);
        vx[i] = ax * 5 + flock.random() - 0.5; vy[i] = -1.5 - 2 * flock.random();
        rest[i] = 140 + 200 * flock.random();
        sits[i] = 0;
      } else {
        const dx = seats.x[p] - x[i], dy = seats.y[p] - seats.scroll - y[i], d = Math.hypot(dx, dy);
        if (sits[i] || d < 1.4) { x[i] += dx; y[i] += dy; vx[i] = vy[i] = roll[i] = 0; sits[i] = 1; continue; }
        const speed = Math.min(FAST * 1.9, 0.5 + d * 0.06) / d;
        vx[i] += (dx * speed - vx[i]) * 0.11; vy[i] += (dy * speed - vy[i]) * 0.11;
        x[i] += vx[i]; y[i] += vy[i];
        continue;
      }
    }

    const room = 8 + 12 * depth[i]; // wer weiter weg ist, sieht enger zusammen aus
    let n = 0, sx = 0, sy = 0, mx = 0, my = 0, px = 0, py = 0;
    for (let k = i * NEAR; k < i * NEAR + NEAR && near[k] >= 0; k += 1) {
      const o = near[k], dx = x[i] - x[o], dy = y[i] - y[o], d = Math.hypot(dx, dy) || 1;
      n += 1; mx += vx[o]; my += vy[o]; px -= dx; py -= dy;
      if (d < room) { sx += (dx / d) * (1 - d / room); sy += (dy / d) * (1 - d / room); }
    }
    if (n) {
      ax += rules.apart * sx * 0.32 + rules.align * (mx / n - vx[i]) * 0.09 + rules.together * (px / n) * 0.0042;
      ay += rules.apart * sy * 0.32 + rules.align * (my / n - vy[i]) * 0.09 + rules.together * (py / n) * 0.0042;
    }
    // Zum freien Himmel zurück, je weiter weg, desto stärker. Gehört zum Zusammenbleiben, hält aber auch ohne die Regel alle im Bild.
    const hx = (home.x - x[i]) / home.rx, hy = (home.y - y[i]) / home.ry, h = Math.hypot(hx, hy) || 1;
    const pull = Math.min(1, h * h) * (rules.together ? 0.052 : 0.012);
    ax += (hx / h) * pull; ay += (hy / h) * pull;
    if (x[i] < 0) ax += 0.12; else if (x[i] > width) ax -= 0.12;
    if (y[i] < 0 && !home.away) ay += 0.12; else if (y[i] > height) ay -= 0.12;
    for (const box of calm) {
      if (x[i] < box.left || x[i] > box.right || y[i] < box.top || y[i] > box.bottom) continue;
      const l = x[i] - box.left, r = box.right - x[i], t = y[i] - box.top, b = box.bottom - y[i], edge = Math.min(l, r, t, b);
      if (edge === l) ax -= 0.2; else if (edge === r) ax += 0.2; else if (edge === t) ay -= 0.2; else ay += 0.2;
    }

    const before = Math.hypot(vx[i], vy[i]) || 1;
    roll[i] += ((vx[i] * ay - vy[i] * ax) / before - roll[i]) * 0.2;
    vx[i] += ax; vy[i] += ay;
    const speed = Math.hypot(vx[i], vy[i]) || 1;
    const fit = Math.max(SLOW, Math.min(scared ? FAST * 1.5 : FAST, speed)) / speed;
    vx[i] *= fit; vy[i] *= fit;
    const pace = 0.65 + 0.5 * depth[i];
    x[i] = Math.max(-MARGIN, Math.min(width + MARGIN, x[i] + vx[i] * pace));
    y[i] = Math.max(-MARGIN, Math.min(height + MARGIN, y[i] + vy[i] * pace));
  }
}

export function leave(flock, seats, i) {
  if (flock.place[i] >= 0) seats.taken[flock.place[i]] = 0;
  flock.place[i] = -1;
  flock.sits[i] = 0;
}

// Freie Plätze im sichtbaren Bereich besetzen, verlassene freigeben. at once: ohne Anflug, für das Standbild.
export function land(flock, seats, height, tries, atOnce = false) {
  const { count, x, y, place, rest, random } = flock;
  const seen = (p) => seats.y[p] > seats.scroll - 30 && seats.y[p] < seats.scroll + height + 10;
  for (let i = 0; i < count; i += 1) {
    if (place[i] >= 0 && !seen(place[i])) { leave(flock, seats, i); flock.vy[i] = -1; rest[i] = 20; }
  }
  if (!seats.open.length) return;
  for (let n = 0; n < tries; n += 1) {
    const p = seats.open[Math.floor(random() * seats.open.length)];
    if (seats.taken[p] || !seen(p)) continue;
    // Von ein paar zufälligen Vögeln landet der nächste.
    let best = -1, far = Infinity;
    for (let k = 0; k < 8; k += 1) {
      const i = Math.floor(random() * count);
      const d = Math.hypot(x[i] - seats.x[p], y[i] - (seats.y[p] - seats.scroll));
      if (place[i] < 0 && (rest[i] <= 0 || atOnce) && d < far) { best = i; far = d; }
    }
    if (best < 0) continue;
    place[best] = p;
    seats.taken[p] = 1;
    if (atOnce) { x[best] = seats.x[p]; y[best] = seats.y[p] - seats.scroll; flock.sits[best] = 1; flock.vx[best] = flock.vy[best] = 0; }
  }
}
