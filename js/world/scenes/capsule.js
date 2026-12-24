// Der Aufzug: ein Seil vom Ballon bis zum Kern, daran eine Kabine, die beim Scrollen mitfährt.
// Links läuft die Wasserleitung vom See bis in die Wolken, so schnell die Pumpe arbeitet.
export default function capsule(world) {
  const { width, height, ink, s, weather, random, edge, ground } = world, narrow = width < 900, margin = parseFloat(getComputedStyle(document.querySelector("main > *")).paddingRight) || 28;
  const x = width - margin / 2 + (narrow ? 1 : 0), size = narrow ? 0.44 : 0.86, head = narrow ? 104 : 150, sea = world.level.wasser.top, core = world.level.kern.top;
  const pipe = { x: Math.max(8, margin * 0.36), w: narrow ? 5 : 11, top: ground(margin * 0.36) - 74 * s, bottom: sea + 90 };
  const goal = () => Math.max(head + 90 * size, Math.min(height - 70, world.view.top + world.view.height * 0.46));
  let y = goal(), v = 0, flow = 0;
  const steam = [];
  world.meters = () => (world.ground(x) - y) / 5;
  world.on("wolke", () => { for (let k = 0; k < 12; k += 1) steam.push({ x: pipe.x, y: pipe.top - k * 5, r: 3 + 3 * random(), a: random() * 6 }); });

  return {
    top: 0, bottom: height, always: true,
    paint(ctx, area) {
      if (area.bottom < pipe.top - 40 || area.top > pipe.bottom + 20) return;
      ctx.fillStyle = ink["pipe-2"]; ctx.fillRect(pipe.x - pipe.w / 2 - 1.5, pipe.top, pipe.w + 3, pipe.bottom - pipe.top);
      ctx.fillStyle = ink.pipe; ctx.fillRect(pipe.x - pipe.w / 2, pipe.top, pipe.w, pipe.bottom - pipe.top);
      ctx.fillStyle = ink["pipe-2"];
      for (let py = pipe.top; py < pipe.bottom; py += 230) ctx.fillRect(pipe.x - pipe.w * 0.8 - 1, py, pipe.w * 1.6 + 2, narrow ? 4 : 8);
    },
    step(dt) {
      const before = y;
      v += ((goal() - y) * 0.05 - v) * 0.16 * dt;
      y += Math.max(-70, Math.min(70, v)) * dt;
      if (Math.abs(goal() - y) > 3500) y = goal();
      if ((before - sea) * (y - sea) < 0) { world.splash?.(x, 9 * Math.sign(y - before)); for (let k = 0; k < 9; k += 1) world.bubble?.(x + (random() - 0.5) * 20, sea + 20 + random() * 40); }
      if (y > sea && y < core && random() < 0.05 * dt) world.bubble?.(x, y - 30 * size, 1.5 + 2 * random());
      if (Math.abs(v) > 6) world.scare.push({ x, y, reach: 90, force: 0.8 });
      flow += 1.5 * (world.pump ?? weather.power) * dt;
      if (random() < 0.035 * Math.min(2, weather.power) * dt && world.shown(pipe.top - 200, pipe.top)) steam.push({ x: pipe.x, y: pipe.top, r: 2 + 2 * random(), a: random() * 6 });
      for (const p of steam) { p.y -= 0.7 * dt; p.x += (weather.wind * 0.9 + 0.2 * Math.sin(weather.time / 14 + p.a)) * dt; p.r += 0.05 * s * dt; }
      while (steam.length && (steam[0].r > 15 * Math.max(0.7, s) || steam.length > 70)) steam.shift();
    },
    draw(ctx) {
      const { view } = world;
      // Die Welle deckt das Rohr zu, darum hier noch einmal davor.
      if (world.shown(sea - 30, sea + 40)) { ctx.fillStyle = ink["pipe-2"]; ctx.fillRect(pipe.x - pipe.w / 2 - 1.5, sea - 24, pipe.w + 3, 56); ctx.fillStyle = ink.pipe; ctx.fillRect(pipe.x - pipe.w / 2, sea - 24, pipe.w, 56); }
      const from = Math.max(view.top - 40, pipe.top), to = Math.min(view.bottom + 40, pipe.bottom);
      if (to > from) {
        ctx.strokeStyle = ink.sip; ctx.lineWidth = pipe.w * 0.62; ctx.lineCap = "round";
        ctx.setLineDash([narrow ? 12 : 26, narrow ? 26 : 44]); ctx.lineDashOffset = flow % (narrow ? 38 : 70) + (from - pipe.top) % (narrow ? 38 : 70);
        ctx.beginPath(); ctx.moveTo(pipe.x, from); ctx.lineTo(pipe.x, to); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.fillStyle = ink["cloud-3"];
      for (const p of steam) { ctx.globalAlpha = Math.max(0, 1 - p.r / (16 * Math.max(0.7, s))); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      const bob = Math.sin(weather.time / 60) * 4, sway = Math.sin(weather.time / 80) * 2 * weather.wind;
      ctx.strokeStyle = ink.cable; ctx.lineWidth = narrow ? 1 : 1.6; ctx.lineCap = "butt";
      ctx.beginPath(); ctx.moveTo(x, Math.max(view.top - 40, head + bob)); ctx.lineTo(x, Math.min(view.bottom + 40, height)); ctx.stroke();
      if (world.shown(head - 90, head + 40)) {
        ctx.save(); ctx.translate(x + sway, head + bob); ctx.scale(size, size);
        ctx.fillStyle = ink.train; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.bezierCurveTo(-46, -36, -36, -82, 0, -82); ctx.bezierCurveTo(36, -82, 46, -36, 9, 0); ctx.fill();
        ctx.fillStyle = ink["train-2"]; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.bezierCurveTo(-18, -36, -14, -82, 0, -82); ctx.bezierCurveTo(14, -82, 18, -36, 4, 0); ctx.fill();
        ctx.fillStyle = ink.cable; ctx.fillRect(-9, 0, 18, 6);
        ctx.restore();
      }
      ctx.save(); ctx.translate(x, y); ctx.scale(size, size); ctx.rotate(Math.max(-0.12, Math.min(0.12, Math.sin(weather.time / 26) * 0.02 * (1 + weather.wind) + weather.quake * 0.1 * Math.sin(weather.time / 3))));
      ctx.fillStyle = ink.cable; ctx.beginPath(); ctx.roundRect(-7, -40, 14, 12, 3); ctx.fill();
      ctx.fillStyle = ink.train; ctx.beginPath(); ctx.roundRect(-23, -31, 46, 62, 15); ctx.fill();
      ctx.fillStyle = weather.power > 0.12 ? ink["train-lit"] : ink.pane; ctx.beginPath(); ctx.roundRect(-15, -21, 30, 28, 9); ctx.fill();
      ctx.fillStyle = ink.cable; ctx.beginPath(); ctx.arc(0, -8, 5, 0, 7); ctx.moveTo(8, 7); ctx.arc(0, 7, 8, 0, Math.PI, true); ctx.fill();
      ctx.fillStyle = ink["train-2"]; ctx.fillRect(-23, 13, 46, 4);
      ctx.restore();
    },
    poke(px, py) { if (Math.abs(px - x) > 34 || Math.abs(py - y) > 44) return false; v += 14; return true; },
  };
}
