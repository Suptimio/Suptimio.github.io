// Ein Ort: Das Gebiet wird immer wieder quer geteilt, bis ein Haus auf das Grundstück passt.
// Die ersten Schnitte lassen viel Abstand, das werden die Straßen. free(x, y): darf hier gebaut werden?
export function createTown({ x, y, rx, ry, random, free }) {
  const turn = (random() - 0.5) * 1.1, cos = Math.cos(turn), sin = Math.sin(turn), houses = [];
  const edge = [random() * 7, random() * 7];
  const split = (left, top, w, h, depth) => {
    const wide = w > h, long = wide ? w : h;
    if (long > 30 || (long > 19 && random() < 0.6)) {
      const street = depth < 2 ? 9 : depth < 4 ? 5 : 1.6, cut = long * (0.36 + 0.28 * random());
      if (wide) { split(left, top, cut - street / 2, h, depth + 1); split(left + cut + street / 2, top, w - cut - street / 2, h, depth + 1); }
      else { split(left, top, w, cut - street / 2, depth + 1); split(left, top + cut + street / 2, w, h - cut - street / 2, depth + 1); }
      return;
    }
    if (w < 5 || h < 5) return;
    const mx = left + w / 2, my = top + h / 2, a = Math.atan2(my / ry, mx / rx);
    const out = Math.hypot(mx / rx, my / ry) / (0.8 + 0.12 * Math.sin(3 * a + edge[0]) + 0.1 * Math.sin(5 * a + edge[1]));
    // Zum Rand hin stehen die Häuser lockerer.
    if (out > 1 || random() < out * out * 0.75) return;
    const px = x + mx * cos - my * sin, py = y + mx * sin + my * cos;
    if (free(px, py)) houses.push({ x: px, y: py, w: w - 2.5 - 2 * random(), h: h - 2.5 - 2 * random(), lit: random() });
  };
  const reach = Math.max(rx, ry);
  split(-reach, -reach, 2 * reach, 2 * reach, 0);
  return { houses, cos, sin };
}
