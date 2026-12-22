// Tinte, die sich von einem Punkt aus über die ganze Fläche ausbreitet: eine Folge von clip-path-Pfaden.
const POINTS = 900;
const FRAMES = 36;

// Weiche Welle auf dem Kreis, zwischen -1 und 1.
function ring(waves) {
  const parts = waves.map((n) => [n, Math.random() * Math.PI * 2]);
  return (angle) => parts.reduce((sum, [n, phase]) => sum + Math.sin(angle * n + phase), 0) / waves.length;
}
// Bögen wie am Rand eines Tintenflecks: nach außen rund, nach innen mit Kerben, jeder verschieden breit.
function arches(count, uneven) {
  const phase = Math.random() * Math.PI;
  const width = ring([3, 5, 7]);
  return (angle) => Math.sqrt(Math.abs(Math.sin((angle * count) / 2 + phase + width(angle) * uneven)));
}

const circle = (x, y, r) => {
  let d = "";
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    d += `${i ? "L" : "M"}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
  }
  return `${d}Z`;
};

export function inkFrames(x, y, width, height) {
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const [flow, sway, big, middle, small] = [ring([2, 3, 5]), ring([9, 14, 23]), arches(12, 2.4), arches(38, 5), arches(110, 9)];
  const rim = Array.from({ length: POINTS }, (_, i) => {
    const a = (i / POINTS) * Math.PI * 2;
    const turned = a + sway(a) * 0.05;
    return { cos: Math.cos(turned), sin: Math.sin(turned), flow: flow(a), big: big(a), middle: middle(a), small: small(a) };
  });
  // Spritzer landen vor der Front und wachsen, bis sie eingeholt werden.
  const drops = Array.from({ length: 46 }, () => {
    const a = Math.random() * Math.PI * 2;
    const distance = reach * (0.12 + Math.random() * 0.7);
    return { x: x + Math.cos(a) * distance, y: y + Math.sin(a) * distance, distance, size: 2 + Math.random() ** 3 * 44 };
  });
  return Array.from({ length: FRAMES }, (_, frame) => {
    const t = frame / (FRAMES - 1);
    const front = reach * 1.75 * (t * t * (3 - 2 * t)) ** 0.9;
    let d = "";
    rim.forEach((p, i) => {
      const r = front * (0.72 + p.flow * 0.13 + p.big * 0.2 + p.middle * 0.075) + p.small * Math.min(7, front * 0.03);
      d += `${i ? "L" : "M"}${(x + p.cos * r).toFixed(1)} ${(y + p.sin * r).toFixed(1)}`;
    });
    d += "Z";
    for (const drop of drops) {
      const grown = Math.min(1, Math.max(0, (front * 1.25 - drop.distance) / (reach * 0.12)));
      d += circle(drop.x, drop.y, drop.size * Math.sqrt(grown));
    }
    return { clipPath: `path("${d}")` };
  });
}
