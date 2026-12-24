// Ameisen finden kurze Wege ohne Plan (nach Marco Dorigo, 1992): Jede legt eine Duftspur, der stärkere Duft wird öfter gewählt,
// und weil Duft verfliegt, gewinnt der kürzere Weg.
// nodes: Kammern, edges: { a, b, long }. scent[0]: riecht nach Futter, scent[1]: riecht nach Zuhause.
export function createColony({ nodes, edges, nest, food, count, random }) {
  const doors = nodes.map((_, n) => edges.flatMap((e, i) => (e.a === n || e.b === n ? [i] : [])));
  const scent = [new Float32Array(edges.length).fill(0.1), new Float32Array(edges.length).fill(0.1)];
  const colony = { nodes, edges, scent, food: new Set(food), eaten: 0, halt: 0 };
  colony.ants = Array.from({ length: count }, () => ({ edge: doors[nest][Math.floor(random() * doors[nest].length)], from: nest, t: random(), home: false, walked: 0, side: random() - 0.5, pace: 0.8 + 0.4 * random() }));
  const other = (edge, n) => (edges[edge].a === n ? edges[edge].b : edges[edge].a);

  return Object.assign(colony, {
    step(dt, speed) {
      if (colony.halt > 0) { colony.halt -= dt; return; }
      for (const s of scent) for (let i = 0; i < s.length; i += 1) s[i] = Math.max(0.08, s[i] * 0.9985 ** dt);
      for (const ant of colony.ants) {
        ant.t += (speed * ant.pace * dt) / edges[ant.edge].long;
        if (ant.t < 1) continue;
        const here = other(ant.edge, ant.from);
        ant.walked += edges[ant.edge].long;
        // Je länger sie schon läuft, desto schwächer die Spur. So lernt der Schwarm die Entfernung.
        scent[ant.home ? 0 : 1][ant.edge] = Math.min(9, scent[ant.home ? 0 : 1][ant.edge] + 160 / (200 + ant.walked));
        const last = ant.edge;
        if (!ant.home && colony.food.has(here)) { ant.home = true; ant.walked = 0; } else if (ant.home && here === nest) { ant.home = false; ant.walked = 0; colony.eaten += 1; }
        const ways = doors[here].filter((e) => e !== last), open = ways.length && ant.walked ? ways : doors[here];
        const pull = open.map((e) => scent[ant.home ? 1 : 0][e] ** 1.8 + 0.04);
        let pick = random() * pull.reduce((a, b) => a + b), k = 0;
        while (k < open.length - 1 && (pick -= pull[k]) > 0) k += 1;
        Object.assign(ant, { edge: open[k], from: here, t: 0 });
      }
    },
  });
}
