// Ein Schwarm ohne Anführer (Regeln: Craig Reynolds, 1987): Abstand halten, mitfliegen, zusammenbleiben.
const NEAR = 6;
const REACH = 60; // so weit sieht ein Punkt

export function createSwarm(count, { x, y, spread, slow, fast, room, random }) {
  const make = (fill) => Float32Array.from({ length: count }, fill);
  return {
    count, slow, fast, room, random, frame: 0,
    x: make(() => x + (random() - 0.5) * spread), y: make(() => y + (random() - 0.5) * spread * 0.5),
    vx: make(() => slow + random()), vy: make(() => random() - 0.5),
    fade: new Float32Array(count), // 1: liegt gerade über Text und wird blass gezeichnet
    near: new Int16Array(count * NEAR).fill(-1), busy: new Uint8Array(count), // busy: hat gerade ein eigenes Ziel
  };
}

// home: { x, y, rx, ry } dort bleiben sie. scare: vor diesen Punkten fliehen sie. calm: Textblöcke, um die sie herumziehen.
export function stepSwarm(s, { dt, home, scare, calm }) {
  const { count, x, y, vx, vy, near, busy, room } = s;
  s.frame += 1;
  // Alle in ein Raster aus Kästchen einsortieren. Nachbarn liegen im eigenen Kästchen oder direkt daneben,
  // so muss niemand mit allen anderen verglichen werden.
  const boxes = new Map(), box = (cx, cy) => cx * 4096 + cy;
  for (let i = 0; i < count; i += 1) {
    if (busy[i]) continue;
    const key = box(Math.floor(x[i] / REACH), Math.floor(y[i] / REACH)), list = boxes.get(key);
    if (list) list.push(i); else boxes.set(key, [i]);
  }
  // Reihum sucht jeder vierte seine Nachbarn neu, das merkt niemand.
  for (let i = s.frame % 4; i < count; i += 4) {
    if (busy[i]) continue;
    const best = [];
    const cx = Math.floor(x[i] / REACH), cy = Math.floor(y[i] / REACH);
    for (let n = 0; n < 9; n += 1) {
      for (const o of boxes.get(box(cx + (n % 3) - 1, cy + Math.floor(n / 3) - 1)) ?? []) {
        if (o === i) continue;
        const d = (x[o] - x[i]) ** 2 + (y[o] - y[i]) ** 2;
        if (d > REACH * REACH || (best.length === NEAR && d >= best[NEAR - 1][0])) continue;
        best.push([d, o]);
        best.sort((a, b) => a[0] - b[0]);
        if (best.length > NEAR) best.pop();
      }
    }
    for (let k = 0; k < NEAR; k += 1) near[i * NEAR + k] = best[k]?.[1] ?? -1;
  }
  for (let i = 0; i < count; i += 1) {
    if (busy[i]) continue;
    let ax = 0, ay = 0, n = 0, mx = 0, my = 0, px = 0, py = 0, panic = false;
    for (let k = i * NEAR; k < i * NEAR + NEAR && near[k] >= 0; k += 1) {
      const o = near[k], dx = x[i] - x[o], dy = y[i] - y[o], d = Math.hypot(dx, dy) || 1;
      n += 1; mx += vx[o]; my += vy[o]; px -= dx; py -= dy;
      if (d < room) { ax += (dx / d) * (1 - d / room) * 0.3; ay += (dy / d) * (1 - d / room) * 0.3; }
    }
    if (n) {
      ax += (mx / n - vx[i]) * 0.08 + (px / n) * 0.0035;
      ay += (my / n - vy[i]) * 0.08 + (py / n) * 0.0035;
    }
    const hx = (home.x - x[i]) / home.rx, hy = (home.y - y[i]) / home.ry, h = Math.hypot(hx, hy) || 1, pull = Math.min(3, h * h) * 0.045;
    ax += (hx / h) * pull; ay += (hy / h) * pull;
    for (const t of scare) {
      const dx = x[i] - t.x, dy = y[i] - t.y, d = Math.hypot(dx, dy) || 1;
      if (d < t.reach) { ax += (dx / d) * (1 - d / t.reach) * t.force; ay += (dy / d) * (1 - d / t.reach) * t.force; panic = true; }
    }
    let over = 0;
    for (const b of calm) {
      if (x[i] < b.left || x[i] > b.right || y[i] < b.top || y[i] > b.bottom) continue;
      over = 1;
      const l = x[i] - b.left, r = b.right - x[i], t = y[i] - b.top, u = b.bottom - y[i], edge = Math.min(l, r, t, u);
      if (edge === l) ax -= 0.25; else if (edge === r) ax += 0.25; else if (edge === t) ay -= 0.25; else ay += 0.25;
    }
    s.fade[i] += (over - s.fade[i]) * Math.min(1, 0.12 * dt);
    vx[i] += ax * dt; vy[i] += ay * dt;
    const speed = Math.hypot(vx[i], vy[i]) || 1, fit = Math.max(s.slow, Math.min(panic ? s.fast * 1.7 : s.fast, speed)) / speed;
    vx[i] *= fit; vy[i] *= fit;
    x[i] += vx[i] * dt; y[i] += vy[i] * dt;
  }
}
