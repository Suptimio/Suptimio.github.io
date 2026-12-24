// Die Tropfsteinhöhle: Zapfen, Kristalle und Glühwürmchen an der Decke. Was oben als Regen fällt, tropft hier in den See.
export default function cave(world) {
  const { width, random, ink, s, weather, emit, noise } = world, top = world.level.hoehle.top, sea = world.level.wasser.top;
  const spikes = (count, low, high, seed) => Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.2 + 0.6 * random()) / count) * width, side = Math.abs(x / width - 0.5) * 2;
    return { x, w: (13 + 24 * random()) * s, long: (low + (high - low) * random() ** 2 * (0.35 + 0.9 * side) + 20 * Math.abs(noise(i, seed))) * s };
  });
  const back = spikes(Math.round(width / (54 * s)), 50, 330, 2), front = spikes(Math.round(width / (78 * s)), 30, 250, 5);
  const roof = (x) => top + 30 * s + 26 * s * noise(x / 160 / s, 31);
  const hang = (list, lift) => (ctx, color) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(-10, top - 90 * s);
    for (const p of list) {
      const y = roof(p.x) - lift;
      ctx.lineTo(p.x - p.w * 1.3, y); ctx.quadraticCurveTo(p.x - p.w * 0.3, y + p.long * 0.25, p.x, y + p.long); ctx.quadraticCurveTo(p.x + p.w * 0.3, y + p.long * 0.25, p.x + p.w * 1.3, y);
    }
    ctx.lineTo(width + 10, roof(width)); ctx.lineTo(width + 10, top - 90 * s); ctx.fill();
  };
  const tips = front.map((p) => ({ x: p.x, y: roof(p.x) + p.long })).filter((p) => !world.flats.some((b) => p.x > b.left - 10 && p.x < b.right + 10 && b.bottom > p.y && b.top < sea));
  // Kristalle wachsen in Büscheln am Ufer, jeder hat zwei Seiten in zwei Tönen.
  const bunch = (x, y, count, size) => Array.from({ length: count }, (_, i) => ({ x: x + (i - count / 2) * 15 * s * size, y: y + 12, turn: (i - (count - 1) / 2) * 0.24 + (random() - 0.5) * 0.2, long: (70 + 100 * random() + (i === Math.floor(count / 2) ? 70 : 0)) * s * size, w: (12 + 9 * random()) * s * size, kind: i % 2, lit: 0 }));
  const crystals = [...bunch(width * 0.07, sea, 7, 1.15), ...bunch(width * 0.92, sea, 8, 1.25), ...bunch(width * (width < 700 ? 0.45 : 0.3), sea, 4, 0.6)].sort((a, b) => a.long - b.long).reverse();
  const worms = Array.from({ length: Math.round(width / 17) }, () => { const x = random() * width; return { x, y: roof(x), long: (24 + 120 * random() ** 2) * s, lit: 0, sway: random() * 6 }; });
  const drops = [];
  let ring = 0;
  world.on("kristall", () => { ring = 1; });
  world.on("blitz", () => { ring = 0.8; });
  world.on("tropfen", () => { for (const t of tips) if (random() < 0.7) drops.push({ ...t, v: -random() * 2 }); });
  const walls = (ctx) => {
    for (const flip of [false, true]) {
      ctx.beginPath(); ctx.moveTo(flip ? width : 0, top - 40);
      for (let y = top; y <= sea + 14; y += 20) { const t = (y - top) / (sea - top), d = (18 + 70 * Math.max(0, t - 0.75) * 4 * 0.6 + 26 * noise(y / 90 / s, flip ? 8 : 3)) * s; ctx.lineTo(flip ? width - d : d, y); }
      ctx.lineTo(flip ? width : 0, sea + 14); ctx.fill();
    }
  };

  return {
    top: top - 80, bottom: sea + 60,
    paint(ctx) {
      ctx.beginPath(); ctx.moveTo(0, sea + 60);
      for (let x = 0; x <= width + 12; x += 12) ctx.lineTo(x, world.edge.hoehle(x) - 1);
      ctx.lineTo(width + 12, sea + 60); ctx.clip();
      hang(back, 18 * s)(ctx, ink["rock-2"]);
      ctx.fillStyle = ink.rock; walls(ctx);
      hang(front, 34 * s)(ctx, ink.rock);
      for (const c of crystals) {
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.turn);
        for (const [side, tone] of [[-1, c.kind ? 1 : 3], [1, c.kind ? 2 : 4]]) { ctx.fillStyle = ink[`crystal-${tone}`]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(side * c.w, 0); ctx.lineTo(side * c.w, -c.long * 0.8); ctx.lineTo(0, -c.long); ctx.fill(); }
        ctx.restore();
      }
    },
    step(dt) {
      ring *= 0.988 ** dt;
      const p = world.pointer;
      for (const c of [...crystals, ...worms]) {
        const near = p ? Math.max(0, 1 - Math.hypot(p.x - c.x, p.y - (c.y + (c.w ? -c.long * 0.6 : c.long))) / (190 * s)) : 0;
        c.lit += (Math.max(near, ring * (0.6 + 0.4 * Math.sin(weather.time * 0.5 + c.x))) - c.lit) * 0.12 * dt;
      }
      if (random() < 0.012 * (1 + 7 * weather.wet) * dt && tips.length) drops.push({ ...tips[Math.floor(random() * tips.length)], v: 0 });
      for (const d of drops) {
        d.v += 0.16 * dt; d.y += Math.max(0, d.v) * dt;
        if (d.y > sea) { world.splash?.(d.x, 3.2); d.gone = true; }
      }
      for (let i = drops.length - 1; i >= 0; i -= 1) if (drops[i].gone) drops.splice(i, 1);
    },
    draw(ctx) {
      ctx.strokeStyle = ink.thread; ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (const w of worms) { w.dx = Math.sin(weather.time / 40 + w.sway) * 3 * (1 + weather.quake * 5); ctx.moveTo(w.x, w.y - 20 * s); ctx.quadraticCurveTo(w.x, w.y + w.long * 0.5, w.x + w.dx, w.y + w.long); }
      ctx.stroke();
      ctx.fillStyle = ink.worm;
      for (const w of worms) { ctx.globalAlpha = 0.35 + 0.65 * w.lit; ctx.beginPath(); ctx.arc(w.x + w.dx, w.y + w.long, (2 + 2.6 * w.lit) * Math.max(0.8, s), 0, 7); ctx.fill(); }
      ctx.fillStyle = ink["crystal-5"];
      for (const c of crystals) {
        if (c.lit < 0.02) continue;
        ctx.globalAlpha = Math.min(0.85, c.lit);
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.turn);
        ctx.beginPath(); ctx.moveTo(-c.w, 0); ctx.lineTo(-c.w, -c.long * 0.8); ctx.lineTo(0, -c.long); ctx.lineTo(c.w, -c.long * 0.8); ctx.lineTo(c.w, 0); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = ink.drip;
      ctx.beginPath();
      for (const d of drops) { ctx.moveTo(d.x, d.y - 9 * s); ctx.quadraticCurveTo(d.x + 5 * s, d.y, d.x, d.y + 2 * s); ctx.quadraticCurveTo(d.x - 5 * s, d.y, d.x, d.y - 9 * s); }
      ctx.fill();
    },
    poke(x, y) {
      if (!crystals.some((c) => Math.abs(x - c.x) < 40 * s && y < c.y && y > c.y - c.long - 20)) return false;
      emit("kristall");
      return true;
    },
  };
}
