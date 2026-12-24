const BEAT = 1 / 150; // ein Blinken alle zweieinhalb Sekunden

// Eine Wiese im Wind, darüber Glühwürmchen. Jedes hat seinen eigenen Takt und rückt ihn ein Stück vor,
// wenn in der Nähe eines leuchtet (Mirollo und Strogatz, 1990). Nach einer Weile blinken alle zusammen.
export default function meadow({ width, height, random }) {
  const blades = Array.from({ length: Math.round(Math.min(620, width / 2.6)) }, () => {
    const near = Math.floor(4 * random()) / 3; // vier Reihen hintereinander
    return { x: width * random(), tall: height * (0.16 + 0.17 * random() + 0.2 * near * random()), wide: 1 + 1.7 * near, lean: 0, speed: 0, rest: (random() - 0.5) * 0.35, near };
  }).sort((a, b) => a.near - b.near || a.x - b.x); // in der Reihe nach x, dann ist jeder Pfad schmal und schnell gezeichnet
  const flies = Array.from({ length: Math.round(Math.max(18, Math.min(64, width / 24))) }, () => ({
    x: width * random(), y: height * (0.14 + 0.62 * random()), phase: random(), light: 0, drift: random() * 7, px: 0, py: 0,
  }));
  const reach = Math.max(150, width / 6);
  let time = 0;
  return {
    flies, still: 60,
    step(pointer) {
      time += 1;
      const gust = 0.5 + 0.5 * Math.sin(time * 0.0043);
      for (const b of blades) {
        const wind = (0.1 + 0.3 * gust) * (0.45 + 0.55 * Math.sin(b.x * 0.0085 - time * 0.034) + 0.2 * Math.sin(b.x * 0.031 - time * 0.071));
        let push = 0;
        if (pointer.on) {
          const away = b.x - pointer.x, close = 1 - Math.abs(away) / 110;
          if (close > 0 && pointer.y > height - b.tall * 1.7) push = Math.sign(away || 1) * close * 1.1;
        }
        b.speed = (b.speed + 0.045 * (b.rest + wind + push - b.lean)) * 0.88;
        b.lean += b.speed;
      }
      const lit = [];
      for (const f of flies) {
        f.px = f.x + 26 * Math.sin(time * 0.006 + f.drift) + 9 * Math.sin(time * 0.017 + 2 * f.drift);
        f.py = f.y + 14 * Math.sin(time * 0.009 + 3 * f.drift);
        f.light *= 0.94;
        // Der Zeiger bringt sie aus dem Takt.
        if (pointer.on && pointer.moved && Math.hypot(f.px - pointer.x, f.py - pointer.y) < 90) f.phase = random();
        f.phase += BEAT;
        if (f.phase >= 1) lit.push(f);
      }
      // Wer gerade leuchtet, zieht die Nachbarn mit. Wer dadurch selbst fällig wird, zieht die nächsten mit.
      for (const f of lit) {
        f.phase = 0; f.light = 1;
        for (const o of flies) {
          if (o.light === 1 || lit.includes(o) || Math.hypot(o.px - f.px, o.py - f.py) > reach) continue;
          o.phase += 0.03 + 0.1 * o.phase;
          if (o.phase >= 1) lit.push(o);
        }
      }
    },
    draw(ctx, { glow }) {
      const ink = ctx.fillStyle;
      for (let i = 0; i < blades.length;) {
        const { near } = blades[i], path = new Path2D(), end = Math.min(blades.length, i + 16);
        for (; i < end && blades[i].near === near; i += 1) {
          const b = blades[i], tip = b.x + b.tall * Math.sin(b.lean), top = height - b.tall * Math.cos(b.lean);
          path.moveTo(b.x - b.wide, height + 2);
          path.quadraticCurveTo(b.x - b.wide * 0.6, height - b.tall * 0.55, tip, top);
          path.quadraticCurveTo(b.x + b.wide * 0.9, height - b.tall * 0.5, b.x + b.wide, height + 2);
        }
        ctx.globalAlpha = 0.32 + 0.66 * near;
        ctx.fill(path);
      }
      ctx.fillStyle = glow;
      for (const f of flies) {
        const dot = (r, alpha) => { ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(f.px, f.py, r, 0, 7); ctx.fill(); };
        if (f.light > 0.05) dot(4 + 12 * f.light, 0.2 * f.light);
        dot(1.6 + 2 * f.light, 0.35 + 0.65 * f.light);
      }
      ctx.fillStyle = ink;
    },
  };
}
