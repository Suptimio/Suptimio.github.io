import { createRope, drawRope, stepRope } from "../rope.js";

// Ein Drachen an einer Schnur aus 24 Punkten. Der Wind hebt ihn, bei Gewitter trifft ihn der Blitz (Benjamin Franklin lässt grüßen).
export default function kite(world, box) {
  const { width, s, ink, weather, ground, random } = world, x = width * (width < 700 ? 0.62 : 0.655), y = ground(x) - 26 * s;
  const string = createRope(x, y, 24, Math.min(17 * s, box.height / 42)), tail = createRope(x, y, 12, 9 * s);
  for (const [i, p] of string.entries()) { p.y = p.py = y - i * p.gap; }
  let zap = 0;
  world.kite = () => string.at(-1);
  world.on("blitz", () => { zap = 60; });
  const top = y - 24 * string[1].gap;
  return {
    top: top - 60, bottom: y + 60,
    step(dt) {
      zap -= dt;
      const { wind, time } = weather, end = string.length - 1;
      stepRope(string, { x, y }, (_, i) => (i === end
        ? [0.3 + 0.55 * wind + 0.35 * Math.sin(time / 47), -1.5 - 0.6 * wind + 0.4 * Math.sin(time / 31)]
        : [0.05 * wind, 0.03]), dt, 10);
      stepRope(tail, string.at(-1), () => [0.25 * wind + 0.12 * Math.sin(time / 6), 0.28], dt, 3);
      world.scare.push({ ...string.at(-1), reach: 70 * s, force: 0.7 });
    },
    draw(ctx) {
      const { x: kx, y: ky } = string.at(-1), before = string.at(-4), a = Math.atan2(ky - before.y, kx - before.x) + Math.PI / 2;
      ctx.strokeStyle = zap > 0 && Math.floor(zap / 4) % 2 ? ink.bolt : ink.string; ctx.lineWidth = zap > 0 ? 2.4 : 1.1;
      ctx.beginPath(); drawRope(ctx, string); ctx.stroke();
      ctx.lineWidth = 1.6 * s; ctx.strokeStyle = ink["kite-2"];
      ctx.beginPath(); drawRope(ctx, tail); ctx.stroke();
      ctx.fillStyle = ink["kite-2"];
      for (let i = 3; i < tail.length; i += 3) { const t = tail[i]; ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x - 6 * s, t.y - 4 * s); ctx.lineTo(t.x - 6 * s, t.y + 4 * s); ctx.moveTo(t.x, t.y); ctx.lineTo(t.x + 6 * s, t.y - 4 * s); ctx.lineTo(t.x + 6 * s, t.y + 4 * s); ctx.fill(); }
      ctx.translate(kx, ky); ctx.rotate(a); ctx.scale(s * 1.15, s * 1.15);
      const cut = [[[0, -30], [20, -6], [0, -6], ink.kite], [[0, -30], [-20, -6], [0, -6], ink["kite-2"]], [[0, 28], [20, -6], [0, -6], ink["kite-2"]], [[0, 28], [-20, -6], [0, -6], ink.kite]];
      for (const [p, q, r, color] of cut) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.lineTo(...r); ctx.fill(); }
      ctx.setTransform(ctx.getTransform().multiply(new DOMMatrix().scale(1 / (s * 1.15)).rotate(0, 0, (-a * 180) / Math.PI).translate(-kx, -ky)));
      // Wer hält die Schnur? Eine kleine Figur auf der Wiese.
      const g = ground(x) + 3;
      ctx.strokeStyle = ink.bark; ctx.lineWidth = 3.4 * s; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(x - 12 * s, g); ctx.lineTo(x - 7 * s, g - 12 * s); ctx.lineTo(x - 2 * s, g); ctx.moveTo(x - 7 * s, g - 21 * s); ctx.lineTo(x, y); ctx.stroke();
      ctx.strokeStyle = ink.kite; ctx.lineWidth = 6.5 * s;
      ctx.beginPath(); ctx.moveTo(x - 7 * s, g - 14 * s); ctx.lineTo(x - 7 * s, g - 22 * s); ctx.stroke();
      ctx.fillStyle = ink.bark; ctx.beginPath(); ctx.arc(x - 7 * s, g - 31 * s, 4.6 * s, 0, 7); ctx.fill();
    },
  };
}
kite.scene = "land";
