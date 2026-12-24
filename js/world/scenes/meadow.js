// Gras und Blumen auf der Erdkante. Der Wind biegt sie, der Zeiger drückt sie weg, nach Regen gehen die Blüten auf.
export default function meadow(world) {
  const { width, random, ink, s, ground, weather, noise, emit } = world;
  const blades = Array.from({ length: Math.round(width / 2.9) }, (_, i) => ({ x: i * 2.9 + random() * 3, h: (10 + 22 * random() ** 2) * s, tone: random() < 0.45, bend: 0 }));
  const flowers = Array.from({ length: Math.round(width / (34 * s)) }, () => ({ x: random() * width, h: (24 + 34 * random()) * s, r: (5 + 4 * random()) * s, petals: 5 + Math.floor(random() * 3), kind: Math.floor(random() * 3), at: 0.1 + 0.65 * random(), open: 0, turn: random() * 6 }));
  const lean = (x, h) => {
    const p = world.pointer, gust = weather.wind * (0.35 + 0.5 * noise(x / 190 - weather.time / 38, 3)) + 0.05 * Math.sin(weather.time / 9 + x);
    const near = p && Math.abs(p.y - ground(x)) < 90 ? Math.max(-1, Math.min(1, (x - p.x) / 30)) * Math.max(0, 1 - Math.abs(x - p.x) / 90) : 0;
    return h * (gust * 0.75 + near * 1.1);
  };
  world.on("bluete", () => { for (const f of flowers) f.at *= 0.5; });
  const y = ground(width / 2);
  return {
    top: y - 110, bottom: y + 60,
    step(dt) { for (const f of flowers) f.open += ((weather.wet > f.at ? 1 : 0) - f.open) * 0.02 * dt; },
    draw(ctx) {
      ctx.lineCap = "round";
      for (const tone of [true, false]) {
        ctx.strokeStyle = tone ? ink["grass-2"] : ink.grass; ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        for (const b of blades) {
          if (b.tone !== tone) continue;
          const g = ground(b.x) + 3, l = lean(b.x, b.h);
          ctx.moveTo(b.x, g); ctx.quadraticCurveTo(b.x, g - b.h * 0.6, b.x + l, g - b.h + Math.abs(l) * 0.35);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = ink["grass-2"]; ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      for (const f of flowers) {
        const g = ground(f.x) + 2, h = f.h * (0.45 + 0.55 * f.open), l = lean(f.x, h) * 0.6;
        f.px = f.x + l; f.py = g - h + Math.abs(l) * 0.3;
        ctx.moveTo(f.x, g); ctx.quadraticCurveTo(f.x, g - h * 0.6, f.px, f.py);
      }
      ctx.stroke();
      for (const f of flowers) {
        const r = f.r * (0.35 + 0.65 * f.open);
        ctx.fillStyle = ink[`bloom-${f.kind + 1}`];
        ctx.beginPath();
        for (let k = 0; k < f.petals; k += 1) { const a = f.turn + (k / f.petals) * 6.283; ctx.moveTo(f.px, f.py); ctx.ellipse(f.px + Math.cos(a) * r * 0.62 * f.open, f.py + Math.sin(a) * r * 0.62 * f.open, r * 0.55, r * 0.36, a, 0, 7); }
        ctx.fill();
        ctx.fillStyle = ink["bloom-0"];
        ctx.beginPath(); ctx.arc(f.px, f.py, r * 0.3, 0, 7); ctx.fill();
      }
    },
    poke(x, py) { if (Math.abs(py - ground(x)) > 50) return false; emit("bluete"); return true; },
  };
}
