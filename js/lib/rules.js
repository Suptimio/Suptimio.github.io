// Die Regeln hinter den Bildern. Genau diese Funktionen laufen, und genau diese stehen auf der Seite als Code.

// Fourier: Kreise, die aufeinander sitzen und sich gleichmäßig drehen
export function draw(circles, time) {
  let x = 0, y = 0;
  for (const { turns, radius, start } of circles) {
    x += radius * Math.cos(turns * time + start);
    y += radius * Math.sin(turns * time + start);
  }
  return [x, y];
}

// Gray-Scott: b frisst a, beide verteilen sich
export function react(a, b, nextA, nextB, i, row, { feed, kill }) {
  const spread = (f) => 0.2 * (f[i - 1] + f[i + 1] + f[i - row] + f[i + row])
    + 0.05 * (f[i - row - 1] + f[i - row + 1] + f[i + row - 1] + f[i + row + 1]) - f[i];
  const eaten = a[i] * b[i] * b[i];
  nextA[i] = a[i] + spread(a) - eaten + feed * (1 - a[i]);
  nextB[i] = b[i] + spread(b) / 2 + eaten - (feed + kill) * b[i];
}

// Vogel: Kern Nummer n einer Sonnenblume
export function seed(n, { angle }) {
  const turn = (n * angle * Math.PI) / 180;
  const out = Math.sqrt(n);
  return [out * Math.cos(turn), out * Math.sin(turn)];
}

// Doppelpendel: Beschleunigung beider Arme, Winkel a und b, Tempo va und vb
export function swing(a, b, va, vb) {
  const { sin, cos } = Math, d = a - b;
  const m = 3 - cos(2 * d);
  const fall = 3 * G * sin(a) + G * sin(a - 2 * b);
  const pull = vb * vb + va * va * cos(d);
  const lift = 2 * va * va + 2 * G * cos(a) + vb * vb * cos(d);
  return [(-fall - 2 * sin(d) * pull) / m, (2 * sin(d) * lift) / m];
}
const G = 9.81;

// Clifford-Attraktor: wohin der Punkt als Nächstes springt
export function jump(x, y, { a, b, c, d }) {
  return [
    Math.sin(a * y) + c * Math.cos(a * x),
    Math.sin(b * x) + d * Math.cos(b * y),
  ];
}

// Boids: Was ein Vogel aus seinen Nachbarn macht
export function steer(bird, near, { apart, align, together }) {
  let x = 0, y = 0;
  for (const other of near) {
    const dx = other.x - bird.x, dy = other.y - bird.y;
    const pull = together - (apart * 900) / (dx * dx + dy * dy + 1);
    x += dx * pull * 0.002 + (other.vx - bird.vx) * align * 0.05;
    y += dy * pull * 0.002 + (other.vy - bird.vy) * align * 0.05;
  }
  return [x / near.length, y / near.length];
}
