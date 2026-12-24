// Marching Squares: In jeder Gitterzelle wird nachgesehen, welche Ecken über der Höhe liegen.
// Daraus folgt, durch welche Kanten die Linie läuft. line(x1, y1, x2, y2, level) bekommt jedes Stück.
export function contours({ z, cols, rows, cell }, interval, line) {
  for (let r = 0; r < rows - 1; r += 1) for (let c = 0; c < cols - 1; c += 1) {
    const i = r * cols + c, a = z[i], b = z[i + 1], d = z[i + cols], e = z[i + cols + 1];
    const low = Math.min(a, b, d, e), high = Math.max(a, b, d, e);
    for (let level = Math.floor(low / interval) + 1; level * interval <= high; level += 1) {
      // An sehr steilen Hängen lägen die Linien aufeinander, dort bleibt wie auf echten Karten nur jede fünfte.
      if (high - low > 1.6 * interval && level % 5) continue;
      const h = level * interval, cuts = [];
      if ((a < h) !== (b < h)) cuts.push(c + (h - a) / (b - a), r);
      if ((b < h) !== (e < h)) cuts.push(c + 1, r + (h - b) / (e - b));
      if ((d < h) !== (e < h)) cuts.push(c + (h - d) / (e - d), r + 1);
      if ((a < h) !== (d < h)) cuts.push(c, r + (h - a) / (d - a));
      for (let k = 0; k + 3 < cuts.length; k += 4) line(cuts[k] * cell, cuts[k + 1] * cell, cuts[k + 2] * cell, cuts[k + 3] * cell, h);
    }
  }
}
