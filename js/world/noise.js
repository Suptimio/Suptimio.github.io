// Zufall aus einer Zahl: dieselbe Zahl ergibt immer dieselbe Folge (mulberry32).
export function createRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rauschen nach Ken Perlin: Jede Gitterecke bekommt eine zufällige Richtung, dazwischen wird weich gemischt. Werte etwa -0.7 bis 0.7.
export function createNoise(random) {
  const table = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256);
  for (let i = 0; i < 256; i += 1) {
    table[i] = i;
    gx[i] = Math.cos((i / 256) * 2 * Math.PI);
    gy[i] = Math.sin((i / 256) * 2 * Math.PI);
  }
  for (let i = 255; i > 0; i -= 1) {
    const k = Math.floor(random() * (i + 1)), t = table[i];
    table[i] = table[k]; table[k] = t;
  }
  table.copyWithin(256, 0, 256);
  return (x, y) => {
    const cx = Math.floor(x), cy = Math.floor(y), dx = x - cx, dy = y - cy, c = cx & 255, r = cy & 255;
    const a = table[table[c] + r], b = table[table[c + 1] + r], d = table[table[c] + r + 1], e = table[table[c + 1] + r + 1];
    const u = dx * dx * dx * (dx * (dx * 6 - 15) + 10), v = dy * dy * dy * (dy * (dy * 6 - 15) + 10);
    const top = gx[a] * dx + gy[a] * dy, topRight = gx[b] * (dx - 1) + gy[b] * dy;
    const low = gx[d] * dx + gy[d] * (dy - 1), lowRight = gx[e] * (dx - 1) + gy[e] * (dy - 1);
    const upper = top + u * (topRight - top), lower = low + u * (lowRight - low);
    return upper + v * (lower - upper);
  };
}
