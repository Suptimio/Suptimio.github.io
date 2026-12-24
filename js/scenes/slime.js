const CELL = 4, SENSE = 30, LOOK = 0.5, TURN = 0.3, PACE = 1.3, FULL = 5;

// Schleimpilz: Jeder Punkt riecht links, geradeaus und rechts und geht dahin, wo die Spur am stärksten ist.
// Dabei hinterlässt er selbst Spur. So werden kurze Wege zwischen den Futterstellen dick, lange verschwinden.
export default function slime({ width, height, random }) {
  const cols = Math.ceil(width / CELL) + 2, rows = Math.ceil(height / CELL) + 2;
  let trail = new Float32Array(cols * rows), next = new Float32Array(cols * rows);
  const count = Math.round(Math.max(700, Math.min(4800, (width * height) / 210)));
  const x = new Float32Array(count), y = new Float32Array(count), way = new Float32Array(count);
  // Futter: gleichmäßig verstreut, jede neue Stelle möglichst weit weg von den alten.
  const food = [];
  for (let n = Math.round(Math.max(7, Math.min(16, (width * height) / 70000))); n > 0; n -= 1) {
    let best = null, far = -1;
    for (let k = 0; k < 14; k += 1) {
      const spot = { x: width * (0.04 + 0.92 * random()), y: height * (0.06 + 0.88 * random()) };
      const d = Math.min(1e9, ...food.map((f) => Math.hypot(f.x - spot.x, f.y - spot.y)));
      if (d > far) { far = d; best = spot; }
    }
    food.push(best);
  }
  // Futter riecht man von weitem, das biegt die Wege zu ihm hin.
  const smell = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    for (const f of food) smell[r * cols + c] += 2.2 * Math.exp(-Math.hypot(c * CELL - f.x, r * CELL - f.y) / 55);
  }
  for (let i = 0; i < count; i += 1) {
    way[i] = random() * 2 * Math.PI;
    x[i] = width * random();
    y[i] = height * random();
  }
  const at = (px, py) => {
    const c = (px / CELL) | 0, r = (py / CELL) | 0;
    return px < 0 || py < 0 || c >= cols || r >= rows ? -1 : smell[r * cols + c] + Math.min(FULL, trail[r * cols + c]); // gedeckelt, sonst klebt alles am Futter
  };
  const feed = (px, py, amount) => {
    const c = (px / CELL) | 0, r = (py / CELL) | 0;
    for (let dr = -2; dr <= 2; dr += 1) for (let dc = -2; dc <= 2; dc += 1) {
      if (c + dc > 0 && r + dr > 0 && c + dc < cols - 1 && r + dr < rows - 1) trail[(r + dr) * cols + c + dc] += amount;
    }
  };
  return {
    food, trail: () => trail, still: 700,
    step(pointer) {
      for (let i = 0; i < count; i += 1) {
        // Ab und zu fängt einer beim Futter neu an und probiert einen anderen Weg.
        if (random() < 0.0012) {
          const f = food[Math.floor(random() * food.length)];
          x[i] = f.x; y[i] = f.y; way[i] = random() * 2 * Math.PI;
        }
        const a = way[i], front = at(x[i] + SENSE * Math.cos(a), y[i] + SENSE * Math.sin(a));
        const left = at(x[i] + SENSE * Math.cos(a - LOOK), y[i] + SENSE * Math.sin(a - LOOK));
        const right = at(x[i] + SENSE * Math.cos(a + LOOK), y[i] + SENSE * Math.sin(a + LOOK));
        if (front < left && front < right) way[i] += random() < 0.5 ? TURN : -TURN;
        else if (left > front) way[i] -= TURN;
        else if (right > front) way[i] += TURN;
        way[i] += (random() - 0.5) * 0.12;
        const nx = x[i] + PACE * Math.cos(way[i]), ny = y[i] + PACE * Math.sin(way[i]);
        if (nx < 1 || ny < 1 || nx > width - 1 || ny > height - 1) { way[i] = random() * 2 * Math.PI; continue; }
        x[i] = nx; y[i] = ny;
        trail[((ny / CELL) | 0) * cols + ((nx / CELL) | 0)] += 0.35;
      }
      for (const f of food) feed(f.x, f.y, 0.16);
      if (pointer.on) feed(pointer.x, pointer.y, 1.2);
      // Die Spur verläuft ein wenig und verblasst.
      for (let r = 1; r < rows - 1; r += 1) for (let i = r * cols + 1, end = i + cols - 2; i < end; i += 1) {
        next[i] = (trail[i] * 0.6 + (trail[i - 1] + trail[i + 1] + trail[i - cols] + trail[i + cols]) * 0.1) * 0.965;
      }
      [trail, next] = [next, trail];
    },
    draw(ctx, { calm }) {
      const open = [], faint = [];
      for (let i = 0; i < count; i += 1) (calm.some((b) => x[i] > b.left && x[i] < b.right && y[i] > b.top && y[i] < b.bottom) ? faint : open).push(i);
      for (const [list, alpha] of [[faint, 0.13], [open, 0.76]]) {
        ctx.globalAlpha = alpha;
        for (const i of list) ctx.fillRect(x[i] - 0.8, y[i] - 0.8, 1.6, 1.6);
      }
      ctx.globalAlpha = 0.95;
      for (const f of food) {
        if (calm.some((b) => f.x > b.left && f.x < b.right && f.y > b.top && f.y < b.bottom)) continue;
        ctx.beginPath(); ctx.arc(f.x, f.y, 4, 0, 7); ctx.fill();
      }
    },
  };
}
