import { createColony } from "../colony.js";

// Ein Ameisenbau. Die Gänge leuchten, wo viel Duft liegt. Ein Tipp legt neues Futter hin, die U-Bahn darunter lässt alle kurz erstarren.
export default function ants(world, box) {
  const { width, random, ink, s, weather, emit } = world, left = width * 0.05, right = width * 0.93;
  // Kammern: zufällige Punkte mit Mindestabstand, die nicht unter Text liegen.
  const nodes = [], gap = 128 * s;
  for (let n = 0; n < 1500 && nodes.length < 26; n += 1) {
    const p = { x: left + random() * (right - left), y: box.top + 70 * s + random() * (box.height - 130 * s) };
    if (!world.inFlat(p.x, p.y, 44 * s) && nodes.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > gap)) nodes.push({ ...p, rx: (20 + 16 * random()) * s, ry: (13 + 7 * random()) * s });
  }
  if (nodes.length < 5) return { top: 0, bottom: 0 };
  const far = (a, b) => Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y), edges = [];
  const link = (a, b) => {
    if (edges.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))) return;
    const p = nodes[a], q = nodes[b], long = far(a, b), off = (random() - 0.5) * 0.45, mx = (p.x + q.x) / 2 - (q.y - p.y) * off, my = (p.y + q.y) / 2 + (q.x - p.x) * off;
    if (world.inFlat(mx, my, 14)) return;
    edges.push({ a, b, long, mx, my });
  };
  // Erst alle verbinden (Prim), dann jede Kammer noch mit ihren zwei nächsten.
  const inside = new Set([0]);
  while (inside.size < nodes.length) {
    let best = [0, 0, Infinity];
    for (const a of inside) nodes.forEach((_, b) => { if (!inside.has(b) && far(a, b) < best[2]) best = [a, b, far(a, b)]; });
    inside.add(best[1]);
    link(best[0], best[1]);
    if (!edges.some((e) => e.b === best[1])) { const p = nodes[best[0]], q = nodes[best[1]]; edges.push({ a: best[0], b: best[1], long: best[2], mx: (p.x + q.x) / 2, my: (p.y + q.y) / 2 }); }
  }
  nodes.forEach((_, a) => nodes.map((__, b) => b).filter((b) => b !== a).sort((b, c) => far(a, b) - far(a, c)).slice(0, 2).forEach((b) => { if (far(a, b) < 300 * s) link(a, b); }));
  const nest = nodes.reduce((best, p, i) => (Math.hypot(p.x - width * 0.5, p.y - box.top - box.height * 0.4) < Math.hypot(nodes[best].x - width * 0.5, nodes[best].y - box.top - box.height * 0.4) ? i : best), 0);
  const store = nodes.map((_, i) => i).sort((a, b) => far(nest, b) - far(nest, a)).slice(0, 2);
  const colony = createColony({ nodes, edges, nest, food: store, count: width < 700 ? 46 : 90, random });
  for (let n = 0; n < 1600; n += 1) colony.step(1, 1.5 * s);
  world.on("ubahn", () => { colony.halt = 80; emit("ameisen", "ubahn"); });
  world.on("beben", () => { colony.halt = 120; });
  const at = (e, t) => { const p = nodes[e.a], q = nodes[e.b], u = 1 - t; return [u * u * p.x + 2 * u * t * e.mx + t * t * q.x, u * u * p.y + 2 * u * t * e.my + t * t * q.y]; };
  const trace = (ctx, e) => { ctx.moveTo(nodes[e.a].x, nodes[e.a].y); ctx.quadraticCurveTo(e.mx, e.my, nodes[e.b].x, nodes[e.b].y); };
  const crumbs = new Map(store.map((n) => [n, seeds(n, 9)]));
  function seeds(n, count) { return Array.from({ length: count }, () => [nodes[n].x + (random() - 0.5) * nodes[n].rx * 1.2, nodes[n].y + (random() * 0.5) * nodes[n].ry, (2 + 2 * random()) * s]); }

  return {
    top: box.top, bottom: box.bottom,
    paint(ctx) {
      ctx.lineCap = "round";
      // Ein dunkler Rand und darin der helle Gang, das sieht nach Tiefe aus.
      for (const [color, wide] of [[ink["hollow-2"], 17 * s], [ink.hollow, 12.5 * s]]) {
        ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = wide;
        ctx.beginPath(); for (const e of edges) trace(ctx, e); ctx.stroke();
        ctx.beginPath();
        for (const n of nodes) { const more = wide / 2 - 6 * s; ctx.moveTo(n.x + n.rx + more, n.y); ctx.ellipse(n.x, n.y, n.rx + more, n.ry + more, 0, 0, 7); }
        ctx.fill();
      }
      ctx.fillStyle = ink.egg;
      ctx.beginPath();
      for (let k = 0; k < 9; k += 1) { const ex = nodes[nest].x + (k - 4) * 5 * s, ey = nodes[nest].y + nodes[nest].ry * 0.45 + (k % 3) * 2 * s; ctx.moveTo(ex + 3 * s, ey); ctx.ellipse(ex, ey, 4 * s, 2.6 * s, 0.4 * (k % 2), 0, 7); }
      ctx.fill();
    },
    step(dt) { colony.step(dt, 1.5 * s * (0.8 + 0.4 * weather.wet)); },
    draw(ctx) {
      ctx.lineCap = "round"; ctx.strokeStyle = ink.scent; ctx.lineWidth = 9 * s;
      edges.forEach((e, i) => {
        const much = Math.min(1, (colony.scent[0][i] - 0.1) / 2.2);
        if (much < 0.04) return;
        ctx.globalAlpha = much * 0.75;
        ctx.beginPath(); trace(ctx, e); ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = ink.food;
      ctx.beginPath();
      for (const list of crumbs.values()) for (const [x, y, r] of list) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }
      ctx.fill();
      const loads = [];
      ctx.fillStyle = ctx.strokeStyle = ink.ant; ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      const legs = new Path2D();
      for (const ant of colony.ants) {
        const e = edges[ant.edge], t = e.a === ant.from ? ant.t : 1 - ant.t, [x, y] = at(e, Math.max(0, Math.min(1, t))), [x2, y2] = at(e, t + (e.a === ant.from ? 0.03 : -0.03));
        const a = Math.atan2(y2 - y, x2 - x), c = Math.cos(a), d = Math.sin(a), k = 1.25 * s, side = ant.side * 6 * s, put = (u, v) => [x - d * side + (c * u - d * v) * k, y + c * side + (d * u + c * v) * k];
        for (const [u, rx, ry] of [[-3.6, 2.6, 1.9], [0, 1.5, 1.2], [3, 1.7, 1.5]]) { const p = put(u, 0); ctx.moveTo(p[0] + rx * k * c, p[1] + rx * k * d); ctx.ellipse(...p, rx * k, ry * k, a, 0, 7); }
        const walk = colony.halt > 0 ? 0 : Math.sin(weather.time * 0.6 + ant.side * 20) * 0.9;
        for (const u of [-1.2, 0.2, 1.6]) for (const v of [-1, 1]) { legs.moveTo(...put(u, 0)); legs.lineTo(...put(u + walk * v * (u === 0.2 ? -1 : 1), 3.6 * v)); }
        legs.moveTo(...put(4, 0)); legs.lineTo(...put(6.2, -1.6)); legs.moveTo(...put(4, 0)); legs.lineTo(...put(6.2, 1.6));
        if (ant.home) loads.push(put(6, 0));
      }
      ctx.fill(); ctx.stroke(legs);
      ctx.fillStyle = ink.food;
      ctx.beginPath();
      for (const [x, y] of loads) { ctx.moveTo(x + 2.4 * s, y); ctx.arc(x, y, 2.4 * s, 0, 7); }
      ctx.fill();
    },
    poke(x, y) {
      const n = nodes.reduce((best, p, i) => (Math.hypot(p.x - x, p.y - y) < Math.hypot(nodes[best].x - x, nodes[best].y - y) ? i : best), 0);
      if (n === nest || Math.hypot(nodes[n].x - x, nodes[n].y - y) > 130 * s) return false;
      colony.food.add(n); crumbs.set(n, seeds(n, 9)); emit("ameisen");
      return true;
    },
  };
}
ants.scene = "ants";
