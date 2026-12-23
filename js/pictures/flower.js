import { seed } from "../lib/rules.js";

export default function flower(stage) {
  return {
    settle: 1,
    build() {},
    step: () => false, // steht still, bis jemand etwas ändert
    paint() {
      const { ctx, width, height, ramp, values, pointer } = stage;
      const half = Math.min(width, height) / 2;
      const gap = (half * 0.95) / Math.sqrt(values.seeds);
      ctx.clearRect(0, 0, width, height);
      for (let n = 1; n <= values.seeds; n += 1) {
        const far = Math.sqrt(n / values.seeds);
        let [x, y] = seed(n, values).map((v) => v * gap);
        x += width / 2; y += height / 2;
        let size = gap * (0.32 + 0.42 * far);
        if (pointer.inside) {
          const dx = x - pointer.x, dy = y - pointer.y, d = Math.hypot(dx, dy) || 1;
          const push = Math.max(0, 1 - d / (half * 0.34)) ** 2;
          x += (dx / d) * push * half * 0.13; y += (dy / d) * push * half * 0.13;
          size *= 1 - push * 0.6;
        }
        ctx.fillStyle = ramp.css[Math.round(235 - far * 165)];
        ctx.beginPath();
        ctx.arc(x, y, size, 0, 7);
        ctx.fill();
      }
    },
  };
}
