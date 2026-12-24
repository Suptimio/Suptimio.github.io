import { createTrain } from "../train.js";

// Der Zug fährt auch unter der Erde. Ohne Strom steht er im Dunkeln.
export default function metro(world, box) {
  const { width, ink, s, weather, emit, random } = world, high = 150 * s, top = box.bottom - high - 60 * s, floor = top + high, rail = floor - 12 * s;
  const train = createTrain({ width, s: s * 1.2, wagons: 7, random, pause: 330, start: 0.4, onPass: () => emit("ubahn") });
  const lamps = Array.from({ length: Math.ceil(width / (150 * s)) }, (_, i) => (i + 0.5) * 150 * s);
  let light = 1;
  return {
    top: box.top, bottom: box.bottom + 20,
    paint(ctx) {
      ctx.fillStyle = ink["tube-2"]; ctx.fillRect(0, top - 14 * s, width, high + 28 * s);
      ctx.fillStyle = ink.tube; ctx.fillRect(0, top, width, high);
      // Fliesen
      ctx.fillStyle = ink["tube-3"];
      for (let y = top + 40 * s, r = 0; y < floor - 44 * s; y += 15 * s, r += 1) for (let x = -20 * s + (r % 2) * 16 * s; x < width; x += 32 * s) ctx.fillRect(x, y, 30 * s, 13 * s);
      ctx.fillStyle = ink["tube-2"]; ctx.fillRect(0, floor - 9 * s, width, 9 * s);
      for (let x = 0; x < width; x += 22 * s) ctx.fillRect(x, floor - 13 * s, 11 * s, 6 * s);
      ctx.fillStyle = ink.rail; ctx.fillRect(0, rail - 1 * s, width, 2.5 * s);
      for (let x = width * 0.12; x < width; x += Math.max(330 * s, width / 3.2)) {
        ctx.font = `700 ${17 * s}px Recursive, sans-serif`;
        const text = "Ausstieg Blackout", w = ctx.measureText(text).width + 34 * s;
        ctx.fillStyle = ink.sign; ctx.beginPath(); ctx.roundRect(x, top + 42 * s, w, 30 * s, 4 * s); ctx.fill();
        ctx.fillStyle = ink["sign-2"]; ctx.textBaseline = "middle"; ctx.fillText(text, x + 17 * s, top + 58 * s);
      }
      ctx.fillStyle = ink["tube-2"];
      for (const x of lamps) ctx.fillRect(x - 22 * s, top, 44 * s, 6 * s);
    },
    step(dt) { train.step(dt, weather.power); light += ((weather.power > 0.12 ? 1 : 0) - light) * 0.14 * dt; },
    draw(ctx) {
      ctx.fillStyle = ink.glow; ctx.globalAlpha = 0.32 * light;
      ctx.beginPath();
      for (const x of lamps) { ctx.moveTo(x - 20 * s, top + 6 * s); ctx.lineTo(x + 20 * s, top + 6 * s); ctx.lineTo(x + 58 * s, floor - 12 * s); ctx.lineTo(x - 58 * s, floor - 12 * s); ctx.closePath(); }
      ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = light > 0.5 ? ink.glow : ink["tube-2"];
      for (const x of lamps) ctx.fillRect(x - 18 * s, top + 5 * s, 36 * s, 4 * s);
      train.draw(ctx, rail, { body: ink.metro, trim: ink["metro-2"], glass: ink["tube-2"], lit: ink["train-lit"], wheel: ink.rail, power: light });
      if (light < 0.98) { ctx.globalAlpha = 0.5 * (1 - light); ctx.fillStyle = ink.night; ctx.fillRect(0, top, width, high); }
    },
    poke(x, y) { if (y < top || y > floor) return false; emit("strom"); return true; },
  };
}
metro.scene = "metro";
