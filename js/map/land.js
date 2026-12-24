import { createNoise, createRandom } from "./noise.js";

export const SUMMIT = 2400, DEEP = -260;
const EDGE = 95; // so weit läuft das Gelände neben einem Text aus

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// Das Gelände der ganzen Seite: oben die Gipfel, bei coast das Meer. flats: Textblöcke, dort wird es eben.
// name: der Name als Gebirge, { box, at(x, y) } mit Werten von 0 bis 1. Gibt height(x, y) in Metern zurück.
export function createLand({ width, height, coast, seed, flats = [], name = null }) {
  const noise = createNoise(createRandom(seed));
  const size = Math.max(300, Math.min(460, width * 0.34));
  const slope = (y) => (y < coast ? SUMMIT * ((coast - y) / coast) ** 0.92 : DEEP * smooth((y - coast) / Math.max(1, height - coast) * 1.4));
  const rough = (y) => (y < coast ? 170 + 620 * ((coast - y) / coast) ** 1.3 : 130);
  const plain = (x, y) => {
    // Das Rauschen wird durch sich selbst verbogen, sonst sieht es nach Kieselsteinen aus statt nach Tälern.
    const bx = x / size + 0.35 * noise(x / size + 7.3, y / size), by = y / size + 0.35 * noise(x / size, y / size + 3.1);
    // Grate: Wo das Rauschen durch null geht, knickt sein Betrag, das gibt eine scharfe Kante. Feine Grate sitzen nur auf groben.
    let n = 0.85 * noise(bx, by), weight = 1;
    for (let k = 0, f = 1.7, amp = 0.55; k < 4; k += 1, f *= 2.1, amp *= 0.48) {
      const ridge = Math.max(0, 1 - 2.3 * Math.abs(noise(bx * f + 11 * k, by * f + 5)));
      n += amp * weight * (ridge * ridge - 0.3);
      weight = Math.min(1, 0.25 + ridge);
    }
    return slope(y) + rough(y) * n;
  };
  // Nach Höhe auf der Seite sortiert abgelegt, damit nicht jeder Punkt alle Texte prüfen muss.
  const BAND = 200, beds = [];
  for (const b of flats) {
    const bed = { ...b, level: slope((b.top + b.bottom) / 2) };
    for (let k = Math.max(0, Math.floor((b.top - EDGE) / BAND)); k <= (b.bottom + EDGE) / BAND; k += 1) (beds[k] ??= []).push(bed);
  }
  const flat = (x, y, z) => {
    for (const b of beds[Math.max(0, Math.floor(y / BAND))] ?? []) {
      const dx = Math.max(b.left - x, 0, x - b.right), dy = Math.max(b.top - y, 0, y - b.bottom);
      if (dx > EDGE || dy > EDGE) continue;
      // Der Rand schwankt, sonst sähe man das Rechteck.
      const near = 1 - smooth(Math.sqrt(dx * dx + dy * dy) / (EDGE * (0.72 + 0.9 * Math.min(0.3, noise(x / 80, y / 80)))));
      // Ganz eben wäre langweilig: Ein wenig vom Relief bleibt.
      if (near > 0) z += (b.level + (z - slope(y)) * 0.06 + (slope(y) - b.level) * 0.5 - z) * near;
    }
    return z;
  };
  const rise = name ? (x, y) => 330 * name.at(x, y) : () => 0;
  return { slope, noise, height: (x, y) => flat(x, y, plain(x, y)) + rise(x, y) };
}
