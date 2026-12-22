// Sandkörner auf einer schwingenden Platte. Reine Rechenlogik ohne DOM, geprüft in tools/check-grains.mjs.

// [m, n, Vorzeichen], sortiert nach Frequenz. Für eine dünne Platte wächst f mit m² + n².
export const MODES = [
  [1, 2, -1], [1, 3, 1], [2, 3, -1], [1, 4, -1], [2, 4, 1], [3, 4, -1], [1, 5, 1], [2, 5, -1],
  [3, 5, 1], [4, 5, -1], [3, 6, -1], [4, 6, 1], [2, 7, -1], [5, 6, -1], [4, 7, -1], [3, 8, -1], [5, 8, -1],
];
export const frequency = ([m, n]) => 22 * (m * m + n * n);

// Feld: Auslenkung u je Rasterpunkt, dazu die Richtung, in die |u| wächst. pull zieht den Sand dagegen.
function finish(u, w, h, pull, slope = u.map(Math.abs)) {
  const gx = new Float32Array(w * h);
  const gy = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const dx = slope[i + 1] - slope[i - 1];
      const dy = slope[i + w] - slope[i - w];
      const len = Math.hypot(dx, dy) || 1;
      gx[i] = dx / len;
      gy[i] = dy / len;
    }
  }
  return { u, gx, gy, w, h, pull };
}

export function fieldFromMode([m, n, sign], size = 256) {
  const u = new Float32Array(size * size);
  let max = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = (x / (size - 1)) * Math.PI;
      const py = (y / (size - 1)) * Math.PI;
      const v = Math.cos(m * px) * Math.cos(n * py) + sign * Math.cos(n * px) * Math.cos(m * py);
      u[y * size + x] = v;
      max = Math.max(max, Math.abs(v));
    }
  }
  for (let i = 0; i < u.length; i++) u[i] /= max;
  return finish(u, size, size, 0.35);
}

// Abstand jedes Rasterpunkts zum nächsten Punkt der Maske.
function distance(mask, w, h) {
  const d = Float32Array.from(mask, (v) => (v ? 0 : 1e6));
  const relax = (i, j, cost) => { if (d[j] + cost < d[i]) d[i] = d[j] + cost; };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (x) relax(i, i - 1, 1);
      if (y) relax(i, i - w, 1);
      if (x && y) relax(i, i - w - 1, 1.4);
      if (y && x < w - 1) relax(i, i - w + 1, 1.4);
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (x < w - 1) relax(i, i + 1, 1);
      if (y < h - 1) relax(i, i + w, 1);
      if (x < w - 1 && y < h - 1) relax(i, i + w + 1, 1.4);
      if (y < h - 1 && x) relax(i, i + w - 1, 1.4);
    }
  }
  return d;
}

// Schrift: Außen zieht es den Sand zum nächsten Buchstaben, innen hüpft er ohne Richtung und verteilt sich gleichmäßig.
export function fieldFromMask(mask, w, h) {
  const outside = distance(mask, w, h);
  return finish(outside.map((v) => (v ? Math.min(1, 0.3 + v / (h * 0.45)) : 0.3)), w, h, 1.2, outside);
}

export function createGrains(n, ax, ay) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * ax;
    pos[i * 3 + 1] = (Math.random() * 2 - 1) * ay;
    pos[i * 3 + 2] = 0.4 + Math.random() * 3.2;
  }
  return { n, ax, ay, pos, vel: new Float32Array(n * 3) };
}

const GRAVITY = 7;

// Ein Zeitschritt. Liefert, wie viele Körner gerade in der Luft sind.
export function step(grains, field, drive, dt) {
  const { n, ax, ay, pos, vel } = grains;
  const { u, gx, gy, w, h, pull } = field;
  let airborne = 0;
  for (let i = 0; i < n * 3; i += 3) {
    if (pos[i + 2] > 0 || vel[i + 2] > 0) {
      airborne++;
      vel[i + 2] -= GRAVITY * dt;
      pos[i + 2] += vel[i + 2] * dt;
      let x = pos[i] + vel[i] * dt;
      let y = pos[i + 1] + vel[i + 1] * dt;
      if (x > ax || x < -ax) { x = Math.sign(x) * ax; vel[i] *= -1; }
      if (y > ay || y < -ay) { y = Math.sign(y) * ay; vel[i + 1] *= -1; }
      pos[i] = x;
      pos[i + 1] = y;
      if (pos[i + 2] <= 0) pos[i + 2] = vel[i] = vel[i + 1] = vel[i + 2] = 0;
      continue;
    }
    if (drive <= 0) continue;
    const cell = Math.round(((pos[i + 1] / ay + 1) / 2) * (h - 1)) * w + Math.round(((pos[i] / ax + 1) / 2) * (w - 1));
    const a = Math.abs(u[cell]) * drive;
    // Jedes Korn bleibt bei einer etwas anderen Auslenkung liegen, so werden die Linien satt statt hohl.
    if (a < 0.012 + ((i * 0.206) % 1) * 0.13 || Math.random() > 0.5) continue;
    vel[i + 2] = a * (0.5 + Math.random() * 1.1);
    vel[i] = a * ((Math.random() - 0.5) * 0.9 - gx[cell] * pull);
    vel[i + 1] = a * ((Math.random() - 0.5) * 0.9 - gy[cell] * pull);
  }
  return airborne;
}
