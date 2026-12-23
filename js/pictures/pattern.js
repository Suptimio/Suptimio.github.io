import { react } from "../lib/rules.js";

const CELL = 4; // Bildpunkte je Zelle
const FINE = 2; // so viel feiner wird gemalt, damit die Ränder scharf sind
const SPEED = 8; // Rechenschritte je Bild

export default function pattern(stage) {
  let cols, rows, a, b, nextA, nextB, small, pixels, view;

  const drop = (x, y, r) => {
    for (let j = Math.max(1, y - r); j < Math.min(rows - 1, y + r); j += 1) {
      for (let i = Math.max(1, x - r); i < Math.min(cols - 1, x + r); i += 1) if (Math.hypot(i - x, j - y) < r) b[j * cols + i] = 0.9;
    }
  };
  const scatter = () => { for (let n = 0; n < (cols * rows) / 2600; n += 1) drop(Math.floor(Math.random() * cols), Math.floor(Math.random() * rows), 3); };
  // Was rechts hinausläuft, kommt links wieder herein.
  const wrap = (f) => {
    for (let i = 0; i < cols; i += 1) { f[i] = f[(rows - 2) * cols + i]; f[(rows - 1) * cols + i] = f[cols + i]; }
    for (let j = 0; j < rows; j += 1) { f[j * cols] = f[j * cols + cols - 2]; f[j * cols + cols - 1] = f[j * cols + 1]; }
  };

  return {
    settle: 600,
    build() {
      cols = Math.ceil(stage.width / CELL) + 2;
      rows = Math.ceil(stage.height / CELL) + 2;
      [a, b, nextA, nextB] = Array.from({ length: 4 }, () => new Float32Array(cols * rows));
      a.fill(1);
      small = document.createElement("canvas");
      small.width = (cols - 2) * FINE;
      small.height = (rows - 2) * FINE;
      pixels = small.getContext("2d").createImageData(small.width, small.height);
      view = new Uint32Array(pixels.data.buffer);
      scatter();
    },
    step() {
      const { pointer, values } = stage;
      if (pointer.inside) drop(Math.round(pointer.x / CELL), Math.round(pointer.y / CELL), 4);
      for (let n = 0; n < SPEED; n += 1) {
        wrap(a); wrap(b);
        for (let j = 1; j < rows - 1; j += 1) for (let i = 1; i < cols - 1; i += 1) react(a, b, nextA, nextB, j * cols + i, cols, values);
        [a, nextA, b, nextB] = [nextA, a, nextB, b];
      }
      let most = 0;
      for (let i = 0; i < b.length; i += 7) most = Math.max(most, b[i]);
      if (most < 0.05) scatter(); // ausgestorben
    },
    paint() {
      const { ramp, ctx, width, height } = stage;
      for (let y = 0, n = 0; y < small.height; y += 1) {
        const j = Math.floor(y / FINE), v = (y % FINE) / FINE;
        for (let x = 0; x < small.width; x += 1, n += 1) {
          const i = (j + 1) * cols + 1 + Math.floor(x / FINE), u = (x % FINE) / FINE;
          const at = (b[i] * (1 - u) + b[i + 1] * u) * (1 - v) + (b[i + cols] * (1 - u) + b[i + cols + 1] * u) * v;
          // Steiler Anstieg am Rand für eine klare Kante, darüber die Farben nach Dichte
          view[n] = ramp.pixels[at < 0.13 ? 0 : at < 0.15 ? Math.round((at - 0.13) * 5000) : Math.min(255, Math.round(100 + (at - 0.15) * 750))];
        }
      }
      small.getContext("2d").putImageData(pixels, 0, 0);
      ctx.drawImage(small, 0, 0, (small.width / FINE) * CELL, (small.height / FINE) * CELL);
    },
  };
}
