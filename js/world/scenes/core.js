// Der Kern: heiße Schichten, die um einen Mittelpunkt wabern, und Schlote, aus denen es ins Wasser blubbert. Antippen löst ein Beben aus.
export default function core(world) {
  const { width, height, random, ink, s, weather, emit, noise, edge } = world, { top } = world.level.kern;
  const mid = { x: width * 0.5, y: height + 60 * s }, reach = Math.max(width * 0.62, (height - top) * 0.86);
  const vents = (width < 700 ? [0.2, 0.74] : [0.13, 0.36, 0.62, 0.84]).map((at) => ({ x: width * at, h: (60 + 90 * random()) * s, w: (26 + 16 * random()) * s }));
  const blobs = Array.from({ length: 9 }, () => ({ x: width * random(), y: top + (height - top) * random(), r: (12 + 34 * random()) * s, v: 0.2 + 0.5 * random(), at: random() * 6 }));
  let pulse = 0;
  world.on("beben", () => { pulse = 1; });
  return {
    top: top - 200 * s, bottom: height,
    paint(ctx) {
      ctx.fillStyle = ink.kern;
      for (const v of vents) {
        const y = edge.kern(v.x) + 14;
        ctx.beginPath(); ctx.moveTo(v.x - v.w * 1.5, y); ctx.quadraticCurveTo(v.x - v.w * 0.5, y - v.h * 0.3, v.x - v.w * 0.42, y - v.h); ctx.lineTo(v.x + v.w * 0.42, y - v.h); ctx.quadraticCurveTo(v.x + v.w * 0.5, y - v.h * 0.3, v.x + v.w * 1.5, y); ctx.fill();
      }
    },
    step(dt) {
      pulse *= 0.985 ** dt;
      for (const v of vents) if (random() < (0.07 + 0.5 * weather.quake) * dt) world.bubble?.(v.x + (random() - 0.5) * v.w * 0.6, edge.kern(v.x) - v.h + 8, 2 + 6 * random());
      for (const b of blobs) {
        b.y -= b.v * (1 + 3 * pulse) * dt; b.x += Math.sin(weather.time / 60 + b.at) * 0.3 * dt;
        if (b.y < top + 40 * s + b.r) { b.y = height + b.r; b.x = width * random(); }
      }
    },
    draw(ctx) {
      ctx.beginPath(); ctx.rect(0, top + 60 * s, width, height - top); ctx.clip();
      const beat = 1 + 0.018 * Math.sin(weather.time / 34) + 0.09 * pulse * Math.sin(weather.time / 5), p = world.pointer;
      [1, 0.76, 0.54, 0.34, 0.17].forEach((k, i) => {
        ctx.fillStyle = ink[`core-${i + 1}`];
        ctx.beginPath();
        for (let a = 0; a <= 6.3; a += 0.045) {
          const wave = 1 + 0.09 * noise(Math.cos(a) * 1.7 + i * 5, Math.sin(a) * 1.7 + weather.time / 260 + i);
          let r = reach * k * beat * wave;
          // Der Zeiger zieht die Schichten ein Stück zu sich.
          if (p) { const dx = mid.x + Math.cos(a) * r - p.x, dy = mid.y + Math.sin(a) * r * 0.9 - p.y, d = Math.hypot(dx, dy); r += 26 * s * Math.exp(-d * d / (24000 * s)) * Math.sign(Math.hypot(p.x - mid.x, (p.y - mid.y) / 0.9) - r); }
          ctx.lineTo(mid.x + Math.cos(a) * r, mid.y + Math.sin(a) * r * 0.9);
        }
        ctx.fill();
        if (i === 0) { ctx.fillStyle = ink["core-2"]; ctx.beginPath(); for (const b of blobs) { ctx.moveTo(b.x + b.r, b.y); ctx.ellipse(b.x, b.y, b.r, b.r * (1 + 0.1 * Math.sin(weather.time / 20 + b.at)), 0, 0, 7); } ctx.fill(); }
      });
    },
    poke(x, y) { if (y < top + 30) return false; emit("beben"); return true; },
  };
}
