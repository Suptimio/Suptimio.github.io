// Wege im Gelände. A* probiert immer zuerst dort weiter, wo der bisherige Weg plus Luftlinie am billigsten ist.
// price(from, to, length): was ein Schritt kostet, mindestens so viel wie seine Länge.
export function createRoutes({ width, height, cell, land }) {
  const cols = Math.max(2, Math.floor(width / cell)), rows = Math.max(2, Math.floor(height / cell));
  const z = new Float32Array(cols * rows);
  const x = (i) => (i % cols + 0.5) * cell, y = (i) => (Math.floor(i / cols) + 0.5) * cell;
  for (let i = 0; i < z.length; i += 1) z[i] = land.height(x(i), y(i));
  const index = (px, py) => Math.max(0, Math.min(rows - 1, Math.floor(py / cell))) * cols + Math.max(0, Math.min(cols - 1, Math.floor(px / cell)));

  function find(from, to, price) {
    const start = index(...from), goal = index(...to), cost = new Float64Array(z.length).fill(Infinity), back = new Int32Array(z.length).fill(-1), done = new Uint8Array(z.length);
    cost[start] = 0;
    const far = (i) => Math.sqrt((x(i) - x(goal)) ** 2 + (y(i) - y(goal)) ** 2);
    // Ein Heap hält den billigsten Kandidaten immer vorn.
    const heap = [[far(start), start]];
    const push = (item) => {
      let i = heap.push(item) - 1;
      while (i > 0) { const up = (i - 1) >> 1; if (heap[up][0] <= item[0]) break; heap[i] = heap[up]; i = up; }
      heap[i] = item;
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        let i = 0;
        for (;;) {
          let k = 2 * i + 1;
          if (k >= heap.length) break;
          if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k += 1;
          if (heap[k][0] >= last[0]) break;
          heap[i] = heap[k]; i = k;
        }
        heap[i] = last;
      }
      return top[1];
    };
    while (heap.length) {
      const i = pop();
      if (i === goal) break;
      if (done[i]) continue;
      done[i] = 1;
      const c = i % cols, r = (i - c) / cols;
      for (let dr = -2; dr <= 2; dr += 1) for (let dc = -2; dc <= 2; dc += 1) {
        // Acht Nachbarn und die acht Springerzüge, das gibt weichere Richtungen.
        const far2 = Math.abs(dr) + Math.abs(dc);
        if (!far2 || (Math.max(Math.abs(dr), Math.abs(dc)) === 2 && far2 !== 3)) continue;
        if (c + dc < 0 || r + dr < 0 || c + dc >= cols || r + dr >= rows) continue;
        const k = i + dr * cols + dc;
        if (done[k]) continue;
        const next = cost[i] + price(i, k, Math.sqrt(dr * dr + dc * dc) * cell);
        if (next >= cost[k]) continue;
        cost[k] = next; back[k] = i;
        push([next + far(k), k]);
      }
    }
    const path = [to];
    for (let i = back[goal]; i >= 0 && i !== start; i = back[i]) path.push([x(i), y(i)]);
    path.push(from);
    return path.reverse();
  }
  return { z, cols, rows, cell, x, y, index, find };
}

// Ecken abrunden nach Chaikin: jede Ecke durch zwei Punkte kurz davor und danach ersetzen.
export function round(path, times = 2) {
  for (let n = 0; n < times; n += 1) {
    const next = [path[0]];
    for (let i = 0; i < path.length - 1; i += 1) {
      const [[ax, ay], [bx, by]] = [path[i], path[i + 1]];
      next.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    next.push(path.at(-1));
    path = next;
  }
  return path;
}

// Länge messen und einen Punkt nach so vielen Pixeln Weg finden, mit Fahrtrichtung.
export function measure(path) {
  const miles = [0];
  for (let i = 1; i < path.length; i += 1) miles.push(miles[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const length = miles.at(-1);
  const at = (far) => {
    let low = 0, high = miles.length - 1;
    const want = Math.max(0, Math.min(length, far));
    while (high - low > 1) { const mid = (low + high) >> 1; if (miles[mid] <= want) low = mid; else high = mid; }
    const t = (want - miles[low]) / (miles[high] - miles[low] || 1), [a, b] = [path[low], path[high]];
    return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  };
  return { path, miles, length, at };
}
