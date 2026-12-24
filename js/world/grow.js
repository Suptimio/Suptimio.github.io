// Space Colonization (Runions, Lane, Prusinkiewicz, 2007): Im Raum liegen Punkte mit Nahrung, jeder zieht den nächsten Ast zu sich.
// Krone und Wurzeln des Baums kommen aus derselben Funktion, nur die Punkte liegen woanders.
export function grow({ start, points, step, reach, eat }) {
  const nodes = [{ ...start, parent: -1, kids: 0 }], left = points.map((p) => ({ ...p, near: 0, far: Math.hypot(p.x - start.x, p.y - start.y) }));
  for (let from = 0, rounds = 0; left.length && rounds < 400; rounds += 1) {
    const pull = new Map();
    for (const p of left) {
      for (let i = Math.max(1, from); i < nodes.length; i += 1) {
        const d = Math.hypot(p.x - nodes[i].x, p.y - nodes[i].y);
        if (d < p.far) { p.far = d; p.near = i; }
      }
      if (p.far > reach) continue;
      const n = nodes[p.near], v = pull.get(p.near) ?? [0, 0];
      pull.set(p.near, [v[0] + (p.x - n.x) / p.far, v[1] + (p.y - n.y) / p.far]);
    }
    from = nodes.length;
    // Noch zu weit weg: der jüngste Trieb wächst auf den nächsten Punkt zu.
    if (!pull.size) {
      const p = left.reduce((a, b) => (b.far < a.far ? b : a)), n = nodes[p.near];
      pull.set(p.near, [(p.x - n.x) / p.far, (p.y - n.y) / p.far]);
    }
    for (const [i, [dx, dy]] of pull) {
      const long = Math.hypot(dx, dy);
      if (long < 0.05 || nodes[i].kids > 3) continue;
      nodes[i].kids += 1;
      nodes.push({ x: nodes[i].x + (dx / long) * step, y: nodes[i].y + (dy / long) * step, parent: i, kids: 0 });
    }
    if (nodes.length === from) break;
    for (let k = left.length - 1; k >= 0; k -= 1) if (nodes.slice(from).some((n) => Math.hypot(n.x - left[k].x, n.y - left[k].y) < eat)) left.splice(k, 1);
  }
  // Wie viele Spitzen hängen an einem Ast? Danach richtet sich seine Dicke.
  const tips = nodes.map((n) => (n.kids ? 0 : 1));
  for (let i = nodes.length - 1; i > 0; i -= 1) tips[nodes[i].parent] += tips[i];
  return nodes.map((n, i) => ({ ...n, tips: tips[i] }));
}
