// Ein Seil aus Punkten (Verlet-Integration): Die Geschwindigkeit steckt im Unterschied zur letzten Lage,
// danach werden alle Abstände ein paar Mal zurechtgezogen.
export function createRope(x, y, count, gap) {
  return Array.from({ length: count }, (_, i) => ({ x, y: y + i * gap, px: x, py: y + i * gap, gap }));
}
export function stepRope(rope, { x, y }, force, dt, rounds = 6) {
  for (const [i, p] of rope.entries()) {
    if (!i) continue;
    const [fx, fy] = force(i / (rope.length - 1), i), vx = (p.x - p.px) * 0.96, vy = (p.y - p.py) * 0.96;
    p.px = p.x; p.py = p.y;
    p.x += vx + fx * dt; p.y += vy + fy * dt;
  }
  for (let n = 0; n < rounds; n += 1) {
    rope[0].x = x; rope[0].y = y;
    for (let i = 1; i < rope.length; i += 1) {
      const a = rope[i - 1], b = rope[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, off = (d - b.gap) / d / (i === 1 ? 1 : 2);
      if (i > 1) { a.x += dx * off; a.y += dy * off; }
      b.x -= dx * off; b.y -= dy * off;
    }
  }
}
export function drawRope(ctx, rope) {
  ctx.moveTo(rope[0].x, rope[0].y);
  for (let i = 1; i < rope.length - 1; i += 1) ctx.quadraticCurveTo(rope[i].x, rope[i].y, (rope[i].x + rope[i + 1].x) / 2, (rope[i].y + rope[i + 1].y) / 2);
  ctx.lineTo(rope.at(-1).x, rope.at(-1).y);
}
