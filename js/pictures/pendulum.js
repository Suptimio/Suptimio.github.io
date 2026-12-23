import { swing } from "../lib/rules.js";

const COUNT = 60;
const TAIL = 26;
const STEPS = 4; // Rechenschritte je Bild
const LASTS = 60 * 28;

export default function pendulum(stage) {
  let all = [], start = [2.35, 2.9], frame = 0;
  const arm = () => Math.min(stage.width, stage.height) * 0.235;
  const ends = ([a, b]) => {
    const l = arm(), x = stage.width / 2 + l * Math.sin(a), y = stage.height / 2 + l * Math.cos(a);
    return [x, y, x + l * Math.sin(b), y + l * Math.cos(b)];
  };
  function restart() {
    frame = 0;
    all = Array.from({ length: COUNT }, (_, n) => ({ state: [start[0] + (n * stage.values.apart) / COUNT, start[1], 0, 0], tail: [] }));
  }
  // Runge-Kutta: vier Proben je Schritt, sonst gewinnt das Pendel Energie aus Rechenfehlern.
  const slope = ([a, b, va, vb]) => [va, vb, ...swing(a, b, va, vb)];
  function move(s, h) {
    const at = (k, f) => s.map((v, i) => v + k[i] * f);
    const k1 = slope(s), k2 = slope(at(k1, h / 2)), k3 = slope(at(k2, h / 2)), k4 = slope(at(k3, h));
    return s.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }
  // Ziehen: beide Winkel so, dass das Ende am Zeiger liegt
  function hold() {
    const { pointer, width, height } = stage;
    const l = arm(), dx = pointer.x - width / 2, dy = pointer.y - height / 2;
    const d = Math.min(Math.hypot(dx, dy), 2 * l - 0.01), way = Math.atan2(dx, dy), bend = Math.acos(d / (2 * l));
    start = [way + bend, way - bend];
    restart();
  }

  return {
    settle: 60 * 9,
    build: restart,
    change: restart,
    step() {
      if (stage.pointer.down) return hold();
      frame += 1;
      if (frame > LASTS) restart();
      for (const p of all) {
        for (let n = 0; n < STEPS; n += 1) p.state = move(p.state, 1 / (60 * STEPS));
        const [, , x, y] = ends(p.state);
        p.tail.push([x, y]);
        if (p.tail.length > TAIL) p.tail.shift();
      }
    },
    paint() {
      const { ctx, width, height, ink, ramp } = stage;
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.lineWidth = 1.4;
      all.forEach((p, n) => {
        const [x, y, x2, y2] = ends(p.state);
        ctx.strokeStyle = ramp.css[Math.round(70 + (n / COUNT) * 175)];
        ctx.globalAlpha = 0.34;
        ctx.beginPath();
        p.tail.forEach((q) => ctx.lineTo(...q));
        ctx.stroke();
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.moveTo(width / 2, height / 2); ctx.lineTo(x, y); ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.arc(x2, y2, 3, 0, 7);
        ctx.fill();
      });
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 4, 0, 7);
      ctx.fill();
    },
  };
}
