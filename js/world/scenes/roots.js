import { grow } from "../grow.js";

// Ein Baum, zur Hälfte über, zur Hälfte unter der Erde. Beide Hälften wachsen mit derselben Funktion.
// Regen lässt die Wurzeln weiterwachsen, das Wasser wandert als Tropfen zum Stamm hinauf.
export default function roots(world, box) {
  const { width, random, ink, s, ground, weather } = world, x = width * (width < 700 ? 0.3 : 0.255), y = ground(x) + 4;
  const deep = Math.min(box.bottom - 30, y + 620 * s) - y, tall = Math.min(270 * s, 290);
  const cloud = (count, test, make) => { const list = []; for (let n = 0; list.length < count && n < count * 30; n += 1) { const p = make(); if (test(p)) list.push(p); } return list; };
  const crownAt = { x: x + 8 * s, y: y - tall * 0.92 };
  const crown = grow({ start: { x, y: y - 40 * s }, step: 7 * s, reach: 120 * s, eat: 11 * s, points: cloud(230, () => true, () => {
    const a = random() * 6.283, r = Math.sqrt(random());
    return { x: crownAt.x + Math.cos(a) * r * tall * 0.66, y: crownAt.y + Math.sin(a) * r * tall * 0.44 };
  }) });
  const below = grow({ start: { x, y }, step: 8 * s, reach: 150 * s, eat: 13 * s, points: cloud(width < 700 ? 260 : 420, (p) => p.y > ground(p.x) + 24 && p.x > 8 && p.x < width - 8 && !world.inFlat(p.x, p.y, 14), () => {
    const down = random();
    return { x: x + (random() - 0.5) * 2 * (width < 700 ? width * 0.75 : width * 0.62) * Math.sqrt(1 - down * 0.8) * random() ** 0.35, y: y + 24 + deep * down };
  }) });
  // Nach der Reihenfolge des Wachsens in Stücke geteilt, je Stück und Dicke ein Pfad. So kostet das Zeichnen fast nichts.
  const PARTS = 40, parts = Array.from({ length: PARTS }, () => new Map());
  below.forEach((n, i) => {
    if (n.parent < 0) return;
    const part = parts[Math.floor((i / below.length) * PARTS)], w = Math.max(1, Math.round(Math.min(13, 1.1 + n.tips ** 0.55 * 0.8) * s * 2) / 2);
    if (!part.has(w)) part.set(w, new Path2D());
    part.get(w).moveTo(below[n.parent].x, below[n.parent].y); part.get(w).lineTo(n.x, n.y);
  });
  const ends = below.map((n, i) => [n, i]).filter(([n, i]) => !n.kids && i > 40).map(([, i]) => i);
  const sips = [], petals = [];
  let grown = 0.5;
  const blossoms = crown.filter((n) => n.tips < 3).map((n) => ({ x: n.x + (random() - 0.5) * 12 * s, y: n.y + (random() - 0.5) * 12 * s, r: (6 + 9 * random()) * s, tone: Math.floor(random() * 3) }));

  return {
    top: crownAt.y - tall * 0.7, bottom: box.bottom + 40,
    paint(ctx) {
      ctx.lineCap = "round"; ctx.strokeStyle = ink.bark;
      for (const n of crown) {
        if (n.parent < 0) continue;
        ctx.lineWidth = Math.min(17, 1 + n.tips ** 0.6 * 1.05) * s;
        ctx.beginPath(); ctx.moveTo(crown[n.parent].x, crown[n.parent].y); ctx.lineTo(n.x, n.y); ctx.stroke();
      }
      ctx.fillStyle = ink.bark;
      ctx.beginPath(); ctx.moveTo(x - 7 * s, y - 60 * s); ctx.quadraticCurveTo(x - 9 * s, y - 14 * s, x - 26 * s, y + 6 * s); ctx.lineTo(x + 26 * s, y + 6 * s); ctx.quadraticCurveTo(x + 9 * s, y - 14 * s, x + 7 * s, y - 60 * s); ctx.fill();
      for (const tone of [0, 1, 2]) {
        ctx.fillStyle = ink[`leaf-${tone + 1}`];
        ctx.beginPath();
        for (const b of blossoms) if (b.tone === tone) { ctx.moveTo(b.x + b.r, b.y); ctx.arc(b.x, b.y, b.r, 0, 7); }
        ctx.fill();
      }
    },
    step(dt) {
      const goal = 0.45 + 0.6 * weather.wet;
      grown += Math.max(-0.0006, Math.min(0.0032, (Math.min(1, goal) - grown) * 0.02)) * dt;
      if (sips.length < 26 && random() < (weather.rain ? 0.25 : 0.035) * dt) {
        const from = ends[Math.floor(random() * ends.length)];
        if (from / below.length < grown) sips.push({ at: from, t: 0 });
      }
      for (const drop of sips) for (drop.t += 0.34 * dt; drop.t >= 1 && drop.at > 0; drop.t -= 1) drop.at = below[drop.at].parent;
      for (let i = sips.length - 1; i >= 0; i -= 1) if (sips[i].at <= 0) sips.splice(i, 1);
      if (petals.length < 60 && random() < 0.05 * weather.wind ** 2 * dt) { const b = blossoms[Math.floor(random() * blossoms.length)]; petals.push({ x: b.x, y: b.y, tone: b.tone, a: random() * 6, v: 0.5 + random() }); }
      for (const p of petals) { p.x += (weather.wind * 2.4 + Math.sin(weather.time / 17 + p.a)) * p.v * dt; p.y += (0.7 + 0.5 * Math.cos(weather.time / 13 + p.a)) * p.v * dt; p.a += 0.05 * dt; }
      for (let i = petals.length - 1; i >= 0; i -= 1) if (petals[i].x > width + 10 || petals[i].y > ground(Math.min(width, petals[i].x)) + 2) petals.splice(i, 1);
    },
    draw(ctx) {
      ctx.lineCap = "round"; ctx.strokeStyle = ink.root;
      const full = grown * PARTS;
      for (let k = 0; k < full; k += 1) { ctx.globalAlpha = Math.min(1, full - k); for (const [w, path] of parts[k]) { ctx.lineWidth = w; ctx.stroke(path); } }
      ctx.globalAlpha = 1;
      ctx.fillStyle = ink.sip;
      ctx.beginPath();
      for (const { at, t } of sips) { const a = below[at], b = below[Math.max(0, a.parent)], px = a.x + (b.x - a.x) * t, py = a.y + (b.y - a.y) * t; ctx.moveTo(px + 3.4 * s, py); ctx.arc(px, py, 3.4 * s, 0, 7); }
      ctx.fill();
      for (const p of petals) { ctx.fillStyle = ink[`leaf-${p.tone + 1}`]; ctx.beginPath(); ctx.ellipse(p.x, p.y, 4.2 * s, 2.6 * s, p.a, 0, 7); ctx.fill(); }
    },
    poke(px, py) { if (py < y || Math.hypot(px - x, py - y) > 500 * s) return false; weather.wet = Math.min(1, weather.wet + 0.3); world.emit("bluete"); return true; },
  };
}
roots.scene = "roots";
