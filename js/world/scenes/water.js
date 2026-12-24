import { drawRope } from "../rope.js";
import { createSwarm, fillSwarm, stepSwarm } from "../swarm.js";

// Der See unter der Erde: Wellen aus einer Reihe gekoppelter Federn, ein Fischschwarm, Quallen, Tang und ab und zu ein Wal.
export default function water(world) {
  const { width, random, ink, s, weather, emit, noise } = world, sea = world.level.wasser.top, floor = world.level.kern.top, deep = world.level.tiefsee.top;
  const CELL = 7, n = Math.ceil(width / CELL) + 2, up = new Float32Array(n), speed = new Float32Array(n);
  world.splash = (x, force) => {
    const c = Math.round(x / CELL);
    for (let k = -4; k <= 4; k += 1) if (c + k >= 0 && c + k < n) speed[c + k] += force * Math.cos((k / 4) * 1.57);
  };
  const count = width < 700 ? 60 : 130, fish = createSwarm(count, { x: width * 0.6, y: sea + 500, spread: 500, slow: 0.7, fast: 1.9, room: 34, random });
  const jellies = Array.from({ length: width < 700 ? 4 : 8 }, (_, i) => ({ x: width * (0.12 + 0.76 * random()), y: deep - 200 + ((floor - deep + 100) * (i + random())) / (width < 700 ? 4 : 8), vx: 0, vy: 0, r: (22 + 26 * random()) * s, beat: random() * 6, tone: i % 2, clear: 1 }));
  for (const j of jellies) for (let k = 0; k < 40 && world.inFlat(j.x, j.y + j.r, j.r * 2); k += 1) j.x = width * (0.08 + 0.84 * random());
  const bubbles = [], food = [], kelp = Array.from({ length: Math.round(width / (34 * s)) }, () => ({ x: random() * width, long: (110 + 330 * random() ** 2) * s, w: (6 + 8 * random()) * s, tone: random() < 0.5, at: random() * 6 }));
  const whale = { x: -900 * s, y: 0, on: false, wait: 260, t: 0, size: Math.max(300, 620 * s) };
  const bubble = (x, y, r = 2 + 5 * random()) => { if (bubbles.length < 140) bubbles.push({ x, y, r: r * Math.max(0.7, s), a: random() * 6 }); };
  world.bubble = bubble;
  world.on("welle", () => { for (let k = 0; k < 5; k += 1) world.splash(random() * width, 7); });
  world.on("blasen", () => { for (let k = 0; k < 46; k += 1) bubble(random() * width, Math.min(floor, world.view.bottom) + random() * 260, 3 + 9 * random()); });
  let last = null;

  return {
    top: sea - 40, bottom: floor + 40,
    paint(ctx, area) {
      // Licht fällt schräg ins Wasser
      if (area.top < sea + 900) {
        ctx.beginPath(); ctx.rect(0, sea + 26, width, 5000); ctx.clip();
        const fade = ctx.createLinearGradient(0, sea, 0, sea + 780 * s);
        fade.addColorStop(0.03, ink["ray-0"]); fade.addColorStop(0.16, ink.ray); fade.addColorStop(1, ink["ray-0"]);
        ctx.fillStyle = fade;
        for (let k = 0; k < 7; k += 1) { const x = (k / 6) * width * 1.1, w = (30 + 70 * Math.abs(noise(k, 77)) * 2) * s; ctx.beginPath(); ctx.moveTo(x, sea); ctx.lineTo(x + w, sea); ctx.lineTo(x + w * 2.2 - 260 * s, sea + 780 * s); ctx.lineTo(x - 330 * s, sea + 780 * s); ctx.fill(); }
      }
    },
    step(dt) {
      const { view } = world, p = world.pointer;
      if (world.shown(sea, sea, 200)) {
        if (p && last && (p.y - sea) * (last.y - sea) <= 0 && Math.abs(p.y - last.y) < 300) world.splash(p.x, Math.min(9, Math.abs(p.y - last.y) * 0.3) * Math.sign(p.y - last.y) + 1);
        else if (p && last && Math.abs(p.y - sea) < 26) world.splash(p.x, Math.min(3, Math.abs(p.x - last.x) * 0.06));
        for (let i = 0; i < n; i += 1) speed[i] += (0.24 * ((up[i - 1] ?? up[i]) + (up[i + 1] ?? up[i]) - 2 * up[i]) - 0.004 * up[i]) * dt;
        for (let i = 0; i < n; i += 1) { speed[i] *= 0.988 ** dt; up[i] = Math.max(-20, Math.min(20, up[i] + speed[i] * dt * 0.8)); }
      }
      last = p && { ...p };
      const t = weather.time / 420, home = { x: width * (0.5 + 0.6 * noise(t, 14)), y: Math.max(sea + 160, Math.min(floor - 160, view.top + view.height * (0.5 + 0.5 * noise(t, 21)))), rx: width * 0.3, ry: view.height * 0.26 };
      stepSwarm(fish, { dt, scare: world.scare, calm: world.flats, home, food });
      for (let i = 0; i < count; i += 1) if (fish.y[i] < sea + 24) { fish.y[i] = sea + 24; fish.vy[i] = Math.abs(fish.vy[i]); }
      for (const f of food) { f.y += 0.5 * dt; f.x += Math.sin(weather.time / 20 + f.y / 30) * 0.3 * dt; }
      for (let i = food.length - 1; i >= 0; i -= 1) {
        for (let k = 0; k < count; k += 1) if (Math.hypot(fish.x[k] - food[i].x, fish.y[k] - food[i].y) < 9) { food[i].left -= 1; break; }
        if (food[i].left < 0 || food[i].y > floor) food.splice(i, 1);
      }
      for (const j of jellies) {
        j.beat += 0.045 * dt;
        const push = Math.max(0, Math.sin(j.beat)) ** 3;
        j.vy += (-push * 0.075 + 0.02) * dt; j.vx += (noise(j.y / 300, weather.time / 500 + j.r) * 0.03) * dt;
        if (p) { const dx = j.x - p.x, dy = j.y - p.y, d = Math.hypot(dx, dy); if (d < 130) { j.vx += (dx / d) * 0.09 * dt; j.vy += (dy / d) * 0.09 * dt; } }
        for (const b of world.flats) if (j.x > b.left - 40 && j.x < b.right + 40 && j.y > b.top - 40 && j.y < b.bottom + 90) j.vx += ((b.left + b.right) / 2 < width / 2 ? 0.07 : -0.07) * dt;
        j.vx *= 0.975 ** dt; j.vy *= 0.975 ** dt; j.x += j.vx * dt; j.y += j.vy * dt;
        if (j.y < deep - 420) j.y = floor - 80;
        if (j.y > floor - 90) j.vy -= 0.05 * dt;
        if (j.x < 30) j.vx += 0.05; if (j.x > width - 30) j.vx -= 0.05;
      }
      for (const b of bubbles) { b.y -= (0.9 + b.r * 0.16) * dt; b.x += Math.sin(weather.time / 11 + b.a) * 0.5 * dt; if (b.y < sea) { world.splash(b.x, 0.9); b.r = 0; } }
      for (let i = bubbles.length - 1; i >= 0; i -= 1) if (!bubbles[i].r || bubbles[i].y < view.top - 900) bubbles.splice(i, 1);
      if (random() < 0.03 * dt) bubble(random() * width, Math.min(floor, view.bottom + 20));
      whale.t += dt;
      if (whale.on) { whale.x += 1.5 * s * dt; if (whale.x > width + whale.size) { whale.on = false; whale.wait = 900; } }
      else if ((whale.wait -= dt) < 0) Object.assign(whale, { on: true, x: -whale.size, y: Math.max(sea + 260 * s, Math.min(floor - 260 * s, view.top + view.height * (0.35 + 0.3 * random()))) });
    },
    draw(ctx) {
      if (whale.on) drawWhale(ctx);
      if (world.shown(floor - 380 * s, floor)) {
        for (const tone of [true, false]) {
          ctx.fillStyle = tone ? ink["kelp-2"] : ink.kelp;
          for (const k of kelp) {
            if (k.tone !== tone) continue;
            // Ein Blatt: am Boden schmal, in der Mitte breit, oben spitz.
            const at = (u, side) => [k.x + Math.sin(weather.time / 48 + k.at + u * 4.4) * u * 24 * s + side * k.w * Math.sin(Math.PI * (0.12 + 0.88 * u)) ** 0.7, floor + 30 - k.long * u];
            ctx.beginPath(); ctx.moveTo(...at(0, -1));
            for (let u = 0.1; u < 0.99; u += 0.1) ctx.lineTo(...at(u, -1));
            ctx.lineTo(...at(1, 0));
            for (let u = 0.9; u > -0.01; u -= 0.1) ctx.lineTo(...at(u, 1));
            ctx.fill();
          }
        }
      }
      for (const tone of [0, 1]) {
        ctx.fillStyle = tone ? ink["fish-2"] : ink.fish;
        fillSwarm(ctx, fish, (i) => {
          const x = fish.x[i], y = fish.y[i];
          if (!world.shown(y, y, 40)) return;
          const v = Math.hypot(fish.vx[i], fish.vy[i]) || 1, c = fish.vx[i] / v, d = fish.vy[i] / v, r = (5.5 + 5 * fish.size[i]) * Math.max(0.75, s), w = Math.sin(weather.time * 0.35 * (0.6 + v * 0.4) + i) * 0.45;
          const at = (a, b) => [x + (c * a - d * b) * r, y + (d * a + c * b) * r];
          ctx.moveTo(...at(1.35, 0)); ctx.quadraticCurveTo(...at(0.5, 0.72), ...at(-0.85, w * 0.4)); ctx.lineTo(...at(-1.6, 0.6 + w)); ctx.lineTo(...at(-1.35, w)); ctx.lineTo(...at(-1.6, -0.6 + w)); ctx.lineTo(...at(-0.85, w * 0.4)); ctx.quadraticCurveTo(...at(0.5, -0.72), ...at(1.35, 0));
        }, tone, 2);
      }
      for (const j of jellies) {
        if (!world.shown(j.y, j.y, 200)) continue;
        // Vor Text fast durchsichtig, wie die Fische.
        j.clear += ((world.inFlat(j.x, j.y + j.r * 1.5, j.r) ? 0.18 : 1) - j.clear) * 0.05;
        drawJelly(ctx, j);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = ink.food;
      ctx.beginPath(); for (const f of food) { ctx.moveTo(f.x + 3, f.y); ctx.arc(f.x, f.y, 3, 0, 7); } ctx.fill();
      ctx.strokeStyle = ink.bubble; ctx.lineWidth = 1.5;
      ctx.beginPath(); for (const b of bubbles) { ctx.moveTo(b.x + b.r, b.y); ctx.arc(b.x, b.y, b.r, 0, 7); } ctx.stroke();
      if (world.shown(sea - 30, sea + 40)) {
        ctx.fillStyle = ink.wasser;
        ctx.beginPath(); ctx.moveTo(0, sea + 28);
        for (let i = 0; i < n; i += 1) ctx.lineTo(i * CELL, sea - up[i]);
        ctx.lineTo(width + CELL, sea + 28); ctx.fill();
        ctx.strokeStyle = ink.shore; ctx.lineWidth = 3 * Math.max(0.8, s);
        ctx.beginPath(); for (let i = 0; i < n; i += 1) ctx.lineTo(i * CELL, sea - up[i]); ctx.stroke();
      }
    },
    poke(x, y) {
      if (y < sea + 30) { world.splash(x, 12); emit("welle"); return true; }
      if (y > floor - 10) return false;
      for (let k = 0; k < 7; k += 1) food.push({ x: x + (random() - 0.5) * 40, y: y + (random() - 0.5) * 24, left: 24 });
      return true;
    },
  };

  function drawJelly(ctx, j) {
    const squeeze = Math.max(0, Math.sin(j.beat)) ** 2, w = j.r * (1.05 - 0.22 * squeeze), h = j.r * (0.85 + 0.25 * squeeze), tone = j.tone ? ink.jelly : ink["jelly-2"];
    ctx.save(); ctx.translate(j.x, j.y); ctx.rotate(Math.max(-0.5, Math.min(0.5, j.vx * 0.5)));
    ctx.strokeStyle = tone; ctx.lineCap = "round";
    for (let k = -3; k <= 3; k += 1) {
      const long = j.r * (k % 2 ? 2.6 : 3.5), x = (k / 3.4) * w * 0.8;
      ctx.lineWidth = (k % 2 ? 1.4 : 3) * s; ctx.globalAlpha = (k % 2 ? 0.9 : 0.6) * j.clear;
      ctx.beginPath();
      drawRope(ctx, Array.from({ length: 10 }, (_, i) => ({ x: x * (1 - i * 0.04) + Math.sin(j.beat * 0.9 - i * 0.55 + k * 0.35) * i * 0.075 * j.r, y: (long * i) / 9 })));
      ctx.stroke();
    }
    ctx.globalAlpha = 0.92 * j.clear; ctx.fillStyle = tone;
    ctx.beginPath(); ctx.moveTo(-w, h * 0.12); ctx.bezierCurveTo(-w * 1.02, -h * 1.3, w * 1.02, -h * 1.3, w, h * 0.12);
    for (let k = 0; k < 6; k += 1) { const x = w - ((k + 1) * w) / 3; ctx.quadraticCurveTo(x + w / 6, h * 0.36, x, h * 0.12); }
    ctx.fill();
    ctx.globalAlpha = 0.5 * j.clear; ctx.fillStyle = ink["jelly-3"];
    ctx.beginPath(); ctx.ellipse(-w * 0.32, -h * 0.5, w * 0.16, h * 0.24, 0.6, 0, 7); ctx.fill();
    ctx.restore();
  }

  // Der Wal ist eine Mittellinie, die schwingt, und darum eine Dicke. Je näher am Schwanz, desto weiter schlägt sie aus.
  function drawWhale(ctx) {
    const L = whale.size, mid = (u) => Math.sin(whale.t / 34 - u * 2.6) * L * 0.055 * (u * u * 1.5 + 0.12), at = (u) => [whale.x + L * (0.5 - u), whale.y + mid(u)];
    const topSide = (u) => 0.105 * Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.07) ** 0.62) * (1 - u * 0.55), low = (u) => 0.125 * Math.sin(Math.PI * Math.min(1, u * 1.02 + 0.045) ** 0.55) * (1 - u * 0.6);
    ctx.fillStyle = ink.whale;
    ctx.beginPath();
    for (let u = 0; u <= 1.001; u += 0.04) { const [x, y] = at(u); ctx.lineTo(x, y - topSide(u) * L); }
    for (let u = 1; u >= -0.001; u -= 0.04) { const [x, y] = at(u); ctx.lineTo(x, y + low(u) * L); }
    ctx.closePath();
    const [tx, ty] = at(0.97), swing = Math.cos(whale.t / 34 - 2.6) * 0.5;
    ctx.moveTo(tx + L * 0.03, ty - L * 0.012);
    ctx.quadraticCurveTo(tx - L * 0.05, ty - L * (0.05 + swing * 0.05), tx - L * 0.15, ty - L * (0.075 + swing * 0.09)); ctx.quadraticCurveTo(tx - L * 0.09, ty - L * 0.01, tx - L * 0.07, ty);
    ctx.quadraticCurveTo(tx - L * 0.09, ty + L * 0.02, tx - L * 0.13, ty + L * (0.06 - swing * 0.09)); ctx.quadraticCurveTo(tx - L * 0.03, ty + L * 0.045, tx + L * 0.03, ty + L * 0.012);
    ctx.fill();
    // Bauch mit Furchen, Flosse, Auge
    ctx.fillStyle = ink["whale-2"];
    ctx.beginPath();
    for (let u = 0.02; u <= 0.5; u += 0.04) { const [x, y] = at(u); ctx.lineTo(x, y + low(u) * L * (0.42 + u * 0.9)); }
    for (let u = 0.5; u >= 0.02; u -= 0.04) { const [x, y] = at(u); ctx.lineTo(x, y + low(u) * L); }
    ctx.fill();
    ctx.strokeStyle = ink.whale; ctx.lineWidth = Math.max(1, L * 0.0028);
    ctx.beginPath();
    for (const k of [0.62, 0.74, 0.86]) for (let u = 0.05; u <= 0.4; u += 0.05) { const [x, y] = at(u); if (u === 0.05) ctx.moveTo(x, y + low(u) * L * k); else ctx.lineTo(x, y + low(u) * L * (k + (1 - k) * u)); }
    ctx.stroke();
    const [fx, fy] = at(0.32), flip = Math.sin(whale.t / 40) * 0.03;
    ctx.fillStyle = ink["whale-3"];
    ctx.beginPath(); ctx.moveTo(fx + L * 0.03, fy + L * 0.05); ctx.quadraticCurveTo(fx - L * 0.02, fy + L * (0.15 + flip), fx - L * 0.14, fy + L * (0.19 + flip * 2)); ctx.quadraticCurveTo(fx - L * 0.09, fy + L * 0.1, fx - L * 0.035, fy + L * 0.05); ctx.fill();
    const [ex, ey] = at(0.115);
    ctx.fillStyle = ink["whale-eye"]; ctx.beginPath(); ctx.arc(ex, ey + L * 0.012, L * 0.006, 0, 7); ctx.fill();
  }
}
