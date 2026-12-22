// Geometrie der parallelen Linien. Reine Rechnung ohne DOM, geprüft in tools/check-lanes.mjs.
// Bildschirmkoordinaten: x nach rechts, y nach unten.

export const LANES = ["studium", "arbeit", "blackout", "kite", "viewlive"];

const round = (v) => Math.round(v * 100) / 100;

// Pfad entlang der Punkte mit runden Ecken, seitlich um offset versetzt (positiv: rechts in Laufrichtung).
// Alle Linien eines Bündels teilen sich die Kurvenmittelpunkte und bleiben deshalb überall gleich weit auseinander.
export function ribbon(points, radius, offset = 0) {
  const n = points.length;
  const dir = [];
  const len = [];
  for (let i = 0; i < n - 1; i++) {
    const [dx, dy] = [points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]];
    len[i] = Math.hypot(dx, dy);
    dir[i] = [dx / len[i], dy / len[i]];
  }
  const at = (p, u, along) => `${round(p[0] + u[0] * along - u[1] * offset)} ${round(p[1] + u[1] * along + u[0] * offset)}`;
  let d = `M${at(points[0], dir[0], 0)}`;
  for (let i = 1; i < n - 1; i++) {
    const [u, v] = [dir[i - 1], dir[i]];
    const cross = u[0] * v[1] - u[1] * v[0];
    const half = Math.tan(Math.atan2(Math.abs(cross), u[0] * v[0] + u[1] * v[1]) / 2);
    if (half < 1e-4) continue;
    const room = Math.min(len[i - 1] / (i === 1 ? 1 : 2), len[i] / (i === n - 2 ? 1 : 2));
    const cut = Math.min(radius * half, room);
    const r = Math.max(cut / half - Math.sign(cross) * offset, 0.01);
    d += `L${at(points[i], u, -cut)}A${round(r)} ${round(r)} 0 0 ${cross > 0 ? 1 : 0} ${at(points[i], v, cut)}`;
  }
  return `${d}L${at(points[n - 1], dir[n - 2], 0)}`;
}

// Buchstaben als Striche auf einem Raster der Höhe 22, Breite w. Spätere Striche liegen über früheren.
export const HEIGHT = 22;
const GLYPHS = {
  A: (w) => [w, [[0, 11], [w, 11]], [[0, 22], [0, 0], [w, 0], [w, 22]]],
  C: (w) => [w - 1, [[w - 1, 0], [0, 0], [0, 22], [w - 1, 22]]],
  E: (w) => [w - 2, [[0, 11], [w - 3, 11]], [[w - 2, 0], [0, 0], [0, 22], [w - 2, 22]]],
  H: (w) => [w, [[0, 11], [w, 11]], [[0, 0], [0, 22]], [[w, 0], [w, 22]]],
  I: () => [0, [[0, 0], [0, 22]]],
  K: (w) => [w, [[w * 0.3, 10], [w, 16], [w, 22]], [[w, 0], [w, 5], [0, 13]], [[0, 0], [0, 22]]],
  L: (w) => [w - 3, [[0, 0], [0, 22], [w - 3, 22]]],
  R: (w) => [w, [[w * 0.25, 11], [w, 16.5], [w, 22]], [[0, 22], [0, 0], [w, 0], [w, 11], [0, 11]], [[0, 7.5], [0, 22]]],
  S: (w) => [w, [[w, 0], [0, 0], [0, 11], [w, 11], [w, 22], [0, 22]]],
  U: (w) => [w, [[0, 0], [0, 22], [w, 22], [w, 0]]],
  4: (w) => [w, [[0, 0], [0, 14], [w, 14]], [[w - 4, 5], [w - 4, 22]]],
  0: (w) => [w, [[w / 2, 0], [w, 0], [w, 22], [0, 22], [0, 0], [w / 2 + 0.5, 0]]],
};

// Setzt ein Wort. Einheit ist der Abstand zweier Linien; x = 0 ist die Mitte des ersten Stamms.
export function setWord(word, w, gap = 7.4) {
  let x = 0;
  const letters = [...word].map((char) => {
    const [width, ...strokes] = GLYPHS[char](w);
    const letter = { char, x, strokes: strokes.map((s) => s.map(([px, py]) => [px + x, py])) };
    x += width + gap;
    return letter;
  });
  return { letters, width: x - gap + LANES.length };
}

// Zu jeder Höhe y die Länge, bis zu der ein Strang gezeichnet sein darf.
export function lengthAt(samples, y) {
  let [lo, hi] = [0, samples.length - 1];
  if (samples[0].y > y) return 0;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].y <= y) lo = mid;
    else hi = mid - 1;
  }
  const [a, b] = [samples[lo], samples[lo + 1]];
  return b ? a.length + ((y - a.y) / (b.y - a.y)) * (b.length - a.length) : a.length;
}
