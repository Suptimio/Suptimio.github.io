import { shortest } from "../shortest.js";

// Ein Pilzgeflecht als Netz. Von der Wasserleitung links läuft immer der kürzeste Weg zu dem Knoten, der dem Zeiger am nächsten liegt.
export default function fungus(world, box) {
  const { width, random, ink, s, weather, emit } = world, gap = 92 * s, nodes = [{ x: -6, y: box.top + box.height * 0.5, r: 0 }], edges = [];
  for (let n = 0; n < 4000 && nodes.length < 170; n += 1) {
    const p = { x: random() * (width + 40) - 10, y: box.top + 50 * s + random() * (box.height - 40 * s), r: (2 + 3.5 * random() ** 2) * s };
    if (!world.inFlat(p.x, p.y, 12) && nodes.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > gap * 0.72)) nodes.push(p);
  }
  nodes.forEach((a, i) => nodes.forEach((b, k) => {
    const long = Math.hypot(a.x - b.x, a.y - b.y);
    if (k > i && long < gap * 1.55 && !world.inFlat((a.x + b.x) / 2, (a.y + b.y) / 2, 8) && random() < 0.8) edges.push({ a: i, b: k, long, off: (random() - 0.5) * 0.35 });
  }));
  const plan = shortest(nodes.length, edges, 0), caps = nodes.map((n, i) => i).filter((i) => i && plan.far[i] < Infinity && random() < 0.16).map((i) => ({ i, up: 0.4, size: (10 + 9 * random()) * s, tone: random() < 0.5 }));
  const open = nodes.map((_, i) => i).filter((i) => i && plan.far[i] < Infinity);
  if (!open.length) return { top: 0, bottom: 0 };
  let goal = open.reduce((a, b) => (plan.far[b] > plan.far[a] ? b : a)), route = [], run = 0, wait = 200;
  const bend = (e) => { const a = nodes[e.a], b = nodes[e.b]; return [(a.x + b.x) / 2 - (b.y - a.y) * e.off, (a.y + b.y) / 2 + (b.x - a.x) * e.off]; };
  const aim = (to) => { goal = to; route = plan.path(to); run = 0; };
  aim(goal);
  world.on("bluete", () => { for (const c of caps) c.boost = 1; });

  return {
    top: box.top, bottom: box.bottom,
    paint(ctx) {
      ctx.strokeStyle = ctx.fillStyle = ink.web; ctx.lineCap = "round";
      for (const e of edges) { ctx.lineWidth = (0.9 + 1.5 * (gap * 1.55 - e.long) / gap) * s; ctx.beginPath(); ctx.moveTo(nodes[e.a].x, nodes[e.a].y); ctx.quadraticCurveTo(...bend(e), nodes[e.b].x, nodes[e.b].y); ctx.stroke(); }
      ctx.beginPath(); for (const n of nodes) { ctx.moveTo(n.x + n.r, n.y); ctx.arc(n.x, n.y, n.r, 0, 7); } ctx.fill();
    },
    step(dt) {
      const p = world.pointer;
      if (p && p.y > box.top && p.y < box.bottom) {
        const near = open.reduce((best, i) => (Math.hypot(nodes[i].x - p.x, nodes[i].y - p.y) < Math.hypot(nodes[best].x - p.x, nodes[best].y - p.y) ? i : best));
        if (near !== goal) { const shared = route.length; aim(near); run = Math.min(shared, route.length) * 0.5; }
        wait = 260;
      } else if ((wait -= dt) < 0) { wait = 260; aim(open[Math.floor(random() * open.length)]); }
      run = Math.min(route.length, run + 0.12 * dt);
      for (const c of caps) { c.boost = (c.boost ?? 0) * 0.996 ** dt; const to = Math.min(1, 0.3 + 0.7 * weather.wet + c.boost * 0.5 + (route.some((r) => edges[r.edge].a === c.i || edges[r.edge].b === c.i) ? 0.4 : 0)); c.up += (to - c.up) * 0.03 * dt; }
    },
    draw(ctx) {
      ctx.strokeStyle = ink["web-2"]; ctx.lineWidth = 4 * s; ctx.lineCap = "round";
      ctx.beginPath();
      route.slice(0, Math.floor(run)).forEach(({ edge }) => { const e = edges[edge]; ctx.moveTo(nodes[e.a].x, nodes[e.a].y); ctx.quadraticCurveTo(...bend(e), nodes[e.b].x, nodes[e.b].y); });
      ctx.stroke();
      if (run >= route.length) { const g = nodes[goal], r = (9 + 2 * Math.sin(weather.time / 12)) * s; ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, 7); ctx.stroke(); }
      for (const c of caps) {
        const n = nodes[c.i], h = c.size * 2.1 * c.up, w = c.size * (0.5 + 0.6 * c.up);
        ctx.strokeStyle = ink.stem; ctx.lineWidth = 4.4 * s;
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.quadraticCurveTo(n.x + 2 * s, n.y - h * 0.5, n.x, n.y - h); ctx.stroke();
        ctx.fillStyle = c.tone ? ink.cap : ink["cap-2"];
        ctx.beginPath(); ctx.moveTo(n.x - w, n.y - h); ctx.bezierCurveTo(n.x - w, n.y - h - w * 1.35, n.x + w, n.y - h - w * 1.35, n.x + w, n.y - h); ctx.quadraticCurveTo(n.x, n.y - h + w * 0.28, n.x - w, n.y - h); ctx.fill();
      }
    },
    poke() { emit("bluete"); return true; },
  };
}
fungus.scene = "relics";
