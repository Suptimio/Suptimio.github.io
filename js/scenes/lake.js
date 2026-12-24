const GRID = 9;

// Ein See aus Linien: Jede Stelle wird von ihren vier Nachbarn gezogen. Mehr braucht eine Welle nicht.
export default function lake({ width, height, random }) {
  const cols = Math.ceil(width / GRID) + 1, rows = Math.round(Math.max(18, Math.min(34, height / 12)));
  const level = new Float32Array(cols * rows), speed = new Float32Array(cols * rows);
  // Hinten liegen die Linien eng, vorn weit: das gibt die Tiefe.
  const line = (r) => 14 + (height - 34) * (r / (rows - 1)) ** 1.7;
  const drop = (px, r, amount) => {
    const c = Math.round(px / GRID);
    for (let dr = -2; dr <= 2; dr += 1) for (let dc = -3; dc <= 3; dc += 1) {
      const [cc, rr] = [c + dc, r + dr];
      if (cc > 0 && rr > 0 && cc < cols - 1 && rr < rows - 1) speed[rr * cols + cc] += amount * Math.exp(-(dr * dr) / 1.5 - (dc * dc) / 4);
    }
  };
  let wait = 20;
  return {
    level, still: 90,
    step(pointer) {
      if (pointer.on && pointer.moved) drop(pointer.x, Math.round((rows - 1) * Math.max(0, (pointer.y - 14) / (height - 34)) ** (1 / 1.7)), Math.min(1.8, 0.5 + pointer.moved * 0.06));
      if ((wait -= 1) < 0) { wait = 40 + 70 * random(); drop(width * random(), Math.floor(rows * random()), 9); }
      for (let r = 1; r < rows - 1; r += 1) for (let i = r * cols + 1, end = i + cols - 2; i < end; i += 1) {
        speed[i] = (speed[i] + 0.17 * (level[i - 1] + level[i + 1] + level[i - cols] + level[i + cols] - 4 * level[i])) * 0.992;
      }
      for (let i = 0; i < level.length; i += 1) level[i] = (level[i] + speed[i]) * 0.999;
    },
    draw(ctx) {
      for (let r = 0; r < rows; r += 1) {
        const near = r / (rows - 1), base = line(r), tall = 1.4 + 3.4 * near;
        ctx.globalAlpha = 0.16 + 0.5 * near;
        ctx.lineWidth = 0.7 + 0.5 * near;
        ctx.beginPath();
        for (let c = 0; c < cols; c += 1) {
          const y = base - 24 * Math.tanh((level[r * cols + c] * tall) / 24);
          if (c) ctx.lineTo(c * GRID, y); else ctx.moveTo(0, y);
        }
        ctx.stroke();
      }
    },
  };
}
