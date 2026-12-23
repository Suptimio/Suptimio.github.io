import { steer } from "../lib/rules.js";

const SIGHT = 110;
const NEAR = 7;
const [SLOW, FAST] = [1.3, 2.9];

export default function swarm(stage) {
  let birds = [];
  return {
    settle: 400,
    build() {
      const { width, height } = stage;
      birds = Array.from({ length: Math.round(Math.min(340, (width * height) / 2300)) }, () => {
        const way = Math.random() * 2 * Math.PI;
        return { x: Math.random() * width, y: Math.random() * height, vx: 2 * Math.cos(way), vy: 2 * Math.sin(way) };
      });
    },
    step() {
      const { width, height, values, pointer } = stage;
      const pushes = birds.map((bird) => {
        const far = (o) => (o.x - bird.x) ** 2 + (o.y - bird.y) ** 2;
        const near = birds.filter((o) => o !== bird && far(o) < SIGHT ** 2).sort((p, q) => far(p) - far(q)).slice(0, NEAR);
        return near.length ? steer(bird, near, values) : [0, 0];
      });
      birds.forEach((bird, i) => {
        bird.vx += pushes[i][0]; bird.vy += pushes[i][1];
        // Am Rand umkehren, vor dem Zeiger fliehen
        const room = 60;
        bird.vx += bird.x < room ? 0.09 : bird.x > width - room ? -0.09 : 0;
        bird.vy += bird.y < room ? 0.09 : bird.y > height - room ? -0.09 : 0;
        if (pointer.inside) {
          const dx = bird.x - pointer.x, dy = bird.y - pointer.y, d = Math.hypot(dx, dy) || 1;
          if (d < 130) { bird.vx += (dx / d) * (1 - d / 130) * 0.9; bird.vy += (dy / d) * (1 - d / 130) * 0.9; }
        }
        const speed = Math.hypot(bird.vx, bird.vy) || 1;
        const fit = Math.max(SLOW, Math.min(FAST, speed)) / speed;
        bird.vx *= fit; bird.vy *= fit;
        bird.x += bird.vx; bird.y += bird.vy;
      });
    },
    paint() {
      const { ctx, width, height, ramp } = stage;
      ctx.clearRect(0, 0, width, height);
      for (const { x, y, vx, vy } of birds) {
        const v = Math.hypot(vx, vy), ux = vx / v, uy = vy / v;
        // Farbe nach Richtung: Wer zusammen fliegt, sieht gleich aus.
        ctx.fillStyle = ramp.css[Math.round(150 + 90 * Math.cos(Math.atan2(vy, vx)))];
        ctx.beginPath();
        ctx.moveTo(x + ux * 9, y + uy * 9);
        ctx.lineTo(x - ux * 5 - uy * 3.6, y - uy * 5 + ux * 3.6);
        ctx.lineTo(x - ux * 2.4, y - uy * 2.4);
        ctx.lineTo(x - ux * 5 + uy * 3.6, y - uy * 5 - ux * 3.6);
        ctx.fill();
      }
    },
  };
}
