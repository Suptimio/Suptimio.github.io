// Ein Zug, für die Brücke und für die U-Bahn. Er fährt so schnell, wie Strom da ist, wartet kurz und kommt zurück.
export function createTrain({ width, s, wagons, random, pause, start = 0, onPass }) {
  const W = 92 * s, GAP = 6 * s, long = wagons * (W + GAP);
  const train = { x: width * start - long, speed: 0, way: 1, wait: 0, long, called: true };
  return Object.assign(train, {
    front: () => (train.way > 0 ? train.x + long : train.x),
    step(dt, power) {
      if (train.wait > 0) { train.wait -= dt * Math.min(1, power * 2); return; }
      train.speed += (7.4 * s * Math.min(1.5, power) - train.speed) * 0.025 * dt;
      train.x += train.way * train.speed * dt;
      if (!train.called && train.front() > 0 && train.front() < width) { train.called = true; onPass?.(); }
      if (train.way > 0 ? train.x > width + 40 : train.x < -long - 40) {
        train.way *= -1; train.called = false; train.speed = 0; train.wait = pause * (0.6 + 0.8 * random());
        train.x = train.way > 0 ? -long - 30 : width + 30;
      }
    },
    // y: Oberkante der Schiene
    draw(ctx, y, { body, trim, glass, lit, wheel, power }) {
      const H = 30 * s, floor = y - 7 * s, { x, way } = train;
      for (let i = 0; i < wagons; i += 1) {
        const left = x + i * (W + GAP), nose = way > 0 ? i === wagons - 1 : i === 0;
        if (left > width + 10 || left + W < -10) continue;
        ctx.fillStyle = wheel;
        ctx.beginPath();
        for (const k of [0.16, 0.3, 0.7, 0.84]) { ctx.moveTo(left + W * k + 5 * s, floor); ctx.arc(left + W * k, floor + 1.5 * s, 5 * s, 0, 7); }
        ctx.rect(left - GAP, floor - 7 * s, GAP + 2, 4 * s);
        ctx.fill();
        ctx.fillStyle = body;
        ctx.beginPath();
        const r = 6 * s, tip = 26 * s;
        if (nose && way > 0) ctx.roundRect(left, floor - H, W, H, [r, tip, r, r]);
        else if (nose) ctx.roundRect(left, floor - H, W, H, [tip, r, r, r]);
        else ctx.roundRect(left, floor - H, W, H, r);
        ctx.fill();
        ctx.fillStyle = trim;
        ctx.fillRect(left + (nose ? 4 * s : 0), floor - 8.5 * s, W - (nose ? 8 * s : 0), 2.6 * s);
        ctx.fillStyle = power > 0.15 ? lit : glass;
        ctx.beginPath();
        for (let k = 0; k < 5; k += 1) {
          if (nose && k === (way > 0 ? 4 : 0)) continue;
          ctx.roundRect(left + (8 + k * 16) * s, floor - H + 6 * s, 11 * s, 11 * s, 2.5 * s);
        }
        if (nose) ctx.roundRect(way > 0 ? left + W - 22 * s : left + 6 * s, floor - H + 6 * s, 16 * s, 10 * s, way > 0 ? [2 * s, 11 * s, 2 * s, 2 * s] : [11 * s, 2 * s, 2 * s, 2 * s]);
        ctx.fill();
      }
    },
  });
}
