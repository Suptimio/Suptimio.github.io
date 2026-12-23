// Vom Pixelbild zur Linie (Marching Squares) und von der Linie zu Kreisen (Fourier-Transformation).

// Kanten einer Zelle: 0 oben, 1 rechts, 2 unten, 3 links. Je Eckenmuster: von welcher Kante zu welcher, innen liegt links.
const CASES = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];

// alpha: Deckkraft 0 bis 255 je Pixel. Liefert geschlossene Linien als Punktlisten.
export function contours(alpha, width, height) {
  const LEVEL = 127.5;
  const next = new Map();
  const edge = (x, y, side) => 2 * ((side === 2 ? y + 1 : y) * width + (side === 1 ? x + 1 : x)) + (side % 2);
  for (let y = 0; y < height - 1; y += 1) {
    for (let x = 0; x < width - 1; x += 1) {
      const i = y * width + x;
      const pattern = (alpha[i] > LEVEL) | ((alpha[i + 1] > LEVEL) << 1) | ((alpha[i + width + 1] > LEVEL) << 2) | ((alpha[i + width] > LEVEL) << 3);
      const sides = CASES[pattern];
      for (let s = 0; s < sides.length; s += 2) next.set(edge(x, y, sides[s]), edge(x, y, sides[s + 1]));
    }
  }
  const place = (id) => {
    const i = id >> 1;
    const down = id % 2;
    const share = (LEVEL - alpha[i]) / (alpha[i + (down ? width : 1)] - alpha[i]);
    return [(i % width) + (down ? 0 : share), Math.floor(i / width) + (down ? share : 0)];
  };
  const lines = [];
  while (next.size) {
    const line = [];
    let id = next.keys().next().value;
    while (next.has(id)) {
      line.push(place(id));
      const to = next.get(id);
      next.delete(id);
      id = to;
    }
    lines.push(line);
  }
  return lines;
}

// count Punkte in gleichem Abstand auf der geschlossenen Linie
export function resample(line, count) {
  const closed = [...line, line[0]];
  const lengths = closed.slice(1).map(([x, y], i) => Math.hypot(x - closed[i][0], y - closed[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  let i = 0, walked = 0;
  return Array.from({ length: count }, (_, n) => {
    const goal = (n / count) * total;
    while (walked + lengths[i] < goal) walked += lengths[i++];
    const share = lengths[i] ? (goal - walked) / lengths[i] : 0;
    return [0, 1].map((axis) => closed[i][axis] + (closed[i + 1][axis] - closed[i][axis]) * share);
  });
}

// Zerlegt die Linie in drehende Kreise, der größte zuerst. Der Kreis ohne Drehung ist der Mittelpunkt.
export function circlesOf(points, fastest) {
  const circles = [];
  for (let turns = -fastest; turns <= fastest; turns += 1) {
    let re = 0, im = 0;
    points.forEach(([x, y], n) => {
      const angle = (-2 * Math.PI * turns * n) / points.length;
      re += x * Math.cos(angle) - y * Math.sin(angle);
      im += x * Math.sin(angle) + y * Math.cos(angle);
    });
    circles.push({ turns, radius: Math.hypot(re, im) / points.length, start: Math.atan2(im, re) });
  }
  const [center] = circles.splice(fastest, 1);
  return [center, ...circles.sort((a, b) => b.radius - a.radius)];
}
