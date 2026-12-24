// Die Schichten: Himmel, Erde, Sand und so weiter bis zum Kern. Reihenfolge und Lage kommen aus dem HTML (data-stratum).
const ROUGH = { himmel: 0, wasser: 0, kern: 26 };

export default function strata(world) {
  const { width, height, noise, ink, random, s } = world;
  const layers = world.all("stratum").map((el, i) => ({ name: el.dataset.stratum, top: i ? world.boxOf(el).top : 0, rough: (ROUGH[el.dataset.stratum] ?? 16) * s, i }));
  const line = (layer) => (x) => layer.top + layer.rough * (noise(x / 330 / s + layer.i * 11, layer.i * 7.3) * 2.6 + noise(x / 70 / s, layer.i * 3.1) * 0.5);
  world.edge = Object.fromEntries(layers.map((l) => [l.name, line(l)]));
  world.ground = world.edge.erde;
  world.level = Object.fromEntries(layers.map((l, i) => [l.name, { top: l.top, bottom: layers[i + 1]?.top ?? height }]));

  const fillBelow = (ctx, edge, bottom, color) => {
    ctx.beginPath();
    ctx.moveTo(0, bottom);
    for (let x = 0; x <= width + 12; x += 12) ctx.lineTo(x, edge(x));
    ctx.lineTo(width + 12, bottom);
    ctx.fillStyle = color;
    ctx.fill();
  };
  // Steine: je Feld im Raster höchstens einer, zufällig verschoben.
  const stones = [];
  for (const layer of layers) {
    const { top, bottom } = world.level[layer.name];
    if (["himmel", "wasser", "tiefsee", "hoehle", "kern"].includes(layer.name)) continue;
    const field = 74 * s;
    for (let y = top + 50; y < bottom - 20; y += field) for (let x = 0; x < width; x += field) {
      const px = x + random() * field, py = y + random() * field, r = (3 + 11 * random() ** 3) * s;
      if (random() < 0.42 && !world.inFlat(px, py, 20)) stones.push({ x: px, y: py, r, flat: 0.55 + 0.3 * random(), turn: random() - 0.5, name: layer.name });
    }
  }
  const stars = Array.from({ length: Math.round(width / 6) }, () => ({ x: random() * width, y: random() ** 1.4 * world.level.himmel.bottom * 0.86, r: 0.5 + 1.1 * random() ** 3 }));

  return {
    top: 0, bottom: height,
    paint(ctx, area) {
      for (const [i, layer] of layers.entries()) {
        const { top, bottom } = world.level[layer.name];
        if (top > area.bottom + 80 || bottom < area.top - 80) continue;
        if (layer.name === "himmel") {
          const air = ctx.createLinearGradient(0, 0, 0, bottom);
          for (const [at, color] of [[0, ink["sky-0"]], [0.42, ink["sky-1"]], [0.8, ink["sky-2"]], [1, ink["sky-3"]]]) air.addColorStop(at, color);
          ctx.fillStyle = air;
          ctx.fillRect(0, area.top, width, area.bottom - area.top);
          if (world.dark()) {
            ctx.fillStyle = ink.star;
            ctx.beginPath();
            for (const star of stars) { ctx.moveTo(star.x + star.r, star.y); ctx.arc(star.x, star.y, star.r, 0, 7); }
            ctx.fill();
          }
          continue;
        }
        fillBelow(ctx, layer.name === "wasser" ? () => layer.top + 26 : line(layer), Math.max(bottom, area.bottom) + 60, ink[layer.name]);
        // Innerhalb einer Schicht liegen Bänder in einem zweiten Ton, wie in einem Steinbruch.
        if (layer.name === "kern") continue;
        const soft = layer.name === "wasser" || layer.name === "tiefsee" || layer.name === "hoehle";
        for (let y = top + 190 * s, k = 1; y < bottom - 40; y += (soft ? 330 : 210 + 120 * Math.abs(Math.sin(k * 2.1 + i))) * s, k += 1) {
          if (y > area.bottom + 90 || y + 420 * s < area.top) continue;
          const wave = (x, off) => y + off + 30 * s * noise(x / 300 / s + k * 5, i * 9 + k);
          const thick = (soft ? 150 : 60 + 60 * Math.abs(Math.sin(k * 4.3 + i))) * s;
          ctx.beginPath();
          for (let x = 0; x <= width + 14; x += 14) ctx.lineTo(x, wave(x, 0));
          for (let x = width + 14; x >= 0; x -= 14) ctx.lineTo(x, wave(x, Math.min(thick, bottom - y - 24) * (1 + 0.7 * noise(x / 240 / s, k + i * 3))));
          ctx.fillStyle = ink[`${layer.name}-2`];
          ctx.fill();
        }
      }
      for (const stone of stones) {
        if (stone.y < area.top - 20 || stone.y > area.bottom + 20) continue;
        ctx.fillStyle = ink[`${stone.name}-3`];
        ctx.beginPath();
        ctx.ellipse(stone.x, stone.y, stone.r, stone.r * stone.flat, stone.turn, 0, 7);
        ctx.fill();
      }
    },
  };
}
