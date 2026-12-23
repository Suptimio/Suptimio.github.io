// Die Farben aller Bilder: eine Reihe wie die Anlassfarben von erhitztem Stahl, je Design eine Fassung (--ramp in base.css).
export function readRamp() {
  const stops = getComputedStyle(document.documentElement).getPropertyValue("--ramp").trim().split(/\s+/)
    .map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  const table = Array.from({ length: 256 }, (_, n) => {
    const at = (n / 255) * (stops.length - 1);
    const i = Math.min(Math.floor(at), stops.length - 2);
    return stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * (at - i)));
  });
  return {
    css: table.map((rgb) => `rgb(${rgb})`),
    // Ein ganzes Pixel auf einmal, Byte-Reihenfolge ABGR
    pixels: Uint32Array.from(table, ([r, g, b]) => (255 << 24) | (b << 16) | (g << 8) | r),
  };
}
