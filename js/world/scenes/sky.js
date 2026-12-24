// Himmel: Sonne oder Mond, Wolken, Regen und Blitze.
export default function sky(world) {
  const { width, random, ink, s, weather, emit } = world, bottom = world.level.himmel.bottom, land = document.querySelector('[data-scene="land"]'), hill = land ? world.boxOf(land).top : bottom;
  const sun = { x: width * (width < 700 ? 0.74 : 0.8), y: Math.min(innerHeight * 0.36, 380), r: Math.max(58, 118 * s) };
  const many = Math.max(6, Math.round(hill / 230)), clouds = Array.from({ length: many }, (_, i) => {
    const size = (0.7 + 0.7 * random()) * s, puffs = [];
    for (let k = 0, x = 0; k < 4 + Math.floor(random() * 3); k += 1) { const r = (24 + 30 * random()) * size; puffs.push({ x, r }); x += r * 1.05; }
    const wide = puffs.at(-1).x;
    return { x: random() * width, y: 120 + (i + 0.5 * random()) * ((hill + 60) / many), puffs, wide, pace: 0.12 + 0.16 * random(), wet: 0, swell: 0 };
  });
  const drops = Array.from({ length: Math.min(230, Math.round(width / 5)) }, () => ({ x: random() * width * 1.3 - width * 0.3, y: random() * bottom, v: 13 + 6 * random() })), splashes = [];
  let bolt = null, heavy = 0;

  world.on("wolke", () => { for (const c of clouds) c.swell = 1; });
  world.on("regen", ({ at }) => { if (at) at.wet = 1; else for (const c of clouds) c.wet = 1; });
  // Blitz: eine Strecke immer wieder halbieren und die Mitte zufällig verschieben.
  world.on("blitz", () => {
    const seen = clouds.filter((c) => world.shown(c.y - 60, c.y + 60)), cloud = (seen.length ? seen : clouds)[Math.floor(random() * (seen.length || clouds.length))];
    const from = { x: cloud.x + cloud.wide / 2, y: cloud.y }, x = width * (0.2 + 0.6 * random()), to = world.kite?.() ?? { x, y: world.ground(x) };
    const split = (a, b, off) => (off < 3 ? [b] : (() => {
      const m = { x: (a.x + b.x) / 2 + (random() - 0.5) * off, y: (a.y + b.y) / 2 + (random() - 0.5) * off * 0.4 };
      return [...split(a, m, off / 2), ...split(m, b, off / 2)];
    })());
    const main = [from, ...split(from, to, Math.max(60, Math.hypot(to.x - from.x, to.y - from.y) * 0.4))];
    const arms = [0.3, 0.5, 0.7].map((at) => { const a = main[Math.floor(main.length * at)]; return [a, ...split(a, { x: a.x + (random() - 0.5) * 220 * s, y: a.y + 130 * s * random() + 40 }, 50)]; });
    bolt = { lines: [main, ...arms], left: 26 };
    world.scare.push({ ...to, reach: 500, force: 2 });
  });

  return {
    top: 0, bottom, clouds,
    paint(ctx) {
      ctx.fillStyle = ink.sun;
      ctx.beginPath(); ctx.arc(sun.x, sun.y, sun.r, 0, 7); ctx.fill();
      if (!world.dark()) return;
      ctx.fillStyle = ink["sun-2"];
      for (const [dx, dy, r] of [[-0.35, -0.3, 0.2], [0.3, -0.45, 0.11], [0.25, 0.25, 0.26], [-0.4, 0.4, 0.12], [-0.02, -0.02, 0.08]]) { ctx.beginPath(); ctx.arc(sun.x + dx * sun.r, sun.y + dy * sun.r, r * sun.r, 0, 7); ctx.fill(); }
    },
    step(dt) {
      const { wind, rain } = weather;
      heavy += ((rain ? 1 : 0) - heavy) * 0.03 * dt;
      for (const c of clouds) {
        c.x += c.pace * (0.3 + wind * 1.6) * s * dt;
        c.swell *= 0.997 ** dt;
        c.wet += ((rain ? 0.9 : 0) - c.wet) * 0.012 * dt;
        if (c.x > width + 60) { c.x = -c.wide - 90 * s; }
      }
      if (rain || splashes.length) {
        const lean = wind * 3.4;
        for (const d of drops) {
          d.y += d.v * dt; d.x += lean * dt;
          const floor = world.ground(Math.max(0, Math.min(width, d.x)));
          if (d.y > floor) { if (world.shown(floor - 20, floor + 20) && splashes.length < 60 && rain) splashes.push({ x: d.x, y: floor, left: 12 }); d.y = world.view.top - 60 - random() * 500; d.x = random() * width * 1.3 - width * 0.3; }
          if (d.y < world.view.top - 700) d.y = world.view.top - random() * 500;
        }
        for (const p of splashes) p.left -= dt;
        while (splashes[0]?.left < 0) splashes.shift();
      }
      if (bolt && (bolt.left -= dt) < 0) bolt = null;
    },
    draw(ctx) {
      for (const c of clouds) {
        if (!world.shown(c.y - 140 * s, c.y + 20)) continue;
        const grow = 1 + 0.22 * c.swell;
        for (const [color, alpha] of [[ink.cloud, 1], [ink["cloud-2"], Math.min(1, c.wet)]]) {
          if (alpha < 0.03) continue;
          ctx.globalAlpha = alpha; ctx.fillStyle = color;
          ctx.beginPath();
          for (const p of c.puffs) { ctx.moveTo(c.x + p.x - p.r * grow, c.y); ctx.arc(c.x + p.x, c.y, p.r * grow, Math.PI, 0); }
          ctx.roundRect(c.x - c.puffs[0].r * grow, c.y - 1, c.wide + (c.puffs[0].r + c.puffs.at(-1).r) * grow, 9 * s, 5 * s);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (heavy > 0.02) {
        const lean = weather.wind * 3.4;
        ctx.strokeStyle = ink.rain; ctx.lineWidth = 1.5; ctx.lineCap = "round"; ctx.globalAlpha = heavy * 0.8;
        ctx.beginPath();
        for (const d of drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - lean * 1.1, d.y - d.v * 1.1); }
        for (const p of splashes) { const r = (12 - p.left) * 0.8; ctx.moveTo(p.x - r, p.y - r * 0.5); ctx.lineTo(p.x - r - 2, p.y - r * 0.5 - 2); ctx.moveTo(p.x + r, p.y - r * 0.5); ctx.lineTo(p.x + r + 2, p.y - r * 0.5 - 2); }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (bolt) {
        ctx.globalAlpha = Math.min(1, bolt.left / 12); ctx.lineJoin = "round"; ctx.lineCap = "round";
        for (const [color, w] of [[ink["bolt-2"], 9], [ink.bolt, 3]]) {
          ctx.strokeStyle = color;
          bolt.lines.forEach((path, i) => { ctx.lineWidth = (i ? w * 0.5 : w) * Math.max(0.7, s); ctx.beginPath(); for (const p of path) ctx.lineTo(p.x, p.y); ctx.stroke(); });
        }
      }
    },
    poke(x, y) {
      // Sonne oder Mond antippen: es wird Nacht oder Tag.
      if (Math.hypot(x - sun.x, y - sun.y) < sun.r) { document.querySelector("[data-theme-toggle]").click(); return true; }
      const cloud = clouds.find((c) => x > c.x - 40 && x < c.x + c.wide + 40 && y > c.y - 70 * s && y < c.y + 16);
      if (cloud) emit("regen");
      return Boolean(cloud);
    },
  };
}
