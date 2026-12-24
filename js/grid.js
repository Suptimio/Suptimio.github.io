// Breitensuche auf dem Raster. Schwarm, Pakete, Zug, Labyrinth und Welle benutzen alle dieselbe.
// solid[i] = 1 heißt: Hier liegt Text oder eine Karte, da geht es nicht durch.

// Abstand jeder Zelle zum nächsten Start, -1 = nicht erreichbar.
export function distances(solid, cols, starts) {
  const dist = new Int32Array(solid.length).fill(-1);
  const queue = [];
  for (const i of starts) if (dist[i] < 0 && !solid[i]) { dist[i] = 0; queue.push(i); }
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k], x = i % cols;
    for (const next of [x > 0 ? i - 1 : -1, x < cols - 1 ? i + 1 : -1, i - cols, i + cols]) {
      if (next < 0 || next >= solid.length || solid[next] || dist[next] >= 0) continue;
      dist[next] = dist[i] + 1;
      queue.push(next);
    }
  }
  return dist;
}

// Die Nachbarzelle, die näher am Ziel liegt. Geradeaus (step) hat Vorrang, sonst entstehen Treppen.
export function downhill(dist, cols, i, step = 0) {
  const x = i % cols;
  for (const d of [step, 1, -1, cols, -cols]) {
    const next = i + d;
    if (!d || next < 0 || next >= dist.length || (d === 1 && x === cols - 1) || (d === -1 && x === 0)) continue;
    if (dist[next] >= 0 && dist[next] < dist[i]) return next;
  }
  return i;
}

export function route(solid, cols, from, to) {
  const dist = distances(solid, cols, [to]);
  if (dist[from] < 0) return [];
  const path = [from];
  let step = 0;
  while (path.at(-1) !== to) {
    const next = downhill(dist, cols, path.at(-1), step);
    step = next - path.at(-1);
    path.push(next);
  }
  return path;
}

export function nearestFree(solid, cols, x, y, reach = 14) {
  const rows = solid.length / cols;
  let best = -1, bestD = Infinity;
  for (let ny = Math.max(0, y - reach); ny <= Math.min(rows - 1, y + reach); ny++) {
    for (let nx = Math.max(0, x - reach); nx <= Math.min(cols - 1, x + reach); nx++) {
      const d = (nx - x) ** 2 + (ny - y) ** 2;
      if (d < bestD && !solid[ny * cols + nx]) { best = ny * cols + nx; bestD = d; }
    }
  }
  return best;
}
