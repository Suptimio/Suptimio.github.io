// Der Maschinenraum: Zahnräder treiben eine Presse, die Pakete auf dem Band prüft, und eine Pumpe, die Wasser bis in die Wolken schickt.
export default function machine(world, box) {
  const { width, ink, s, weather, emit, random } = world, belt = box.bottom - 92 * s, press = width * (width < 700 ? 0.5 : 0.56);
  // Jedes Rad greift ins vorige: gleiche Zahngröße, Winkel so, dass Zahn auf Lücke trifft.
  const M = 6.6 * s, gears = [{ z: 34, x: Math.max(110 * s, width * 0.13), y: box.top + box.height * 0.4, a0: 0, ratio: 1, tone: 1 }];
  const teeth = [16, 26, 12, 40, 18, 28, 14, 36, 20], turns = [0.55, -0.7, 0.5, -0.25, 0.75, -0.6, 0.45, -0.2, 0.4];
  for (let k = 0; gears.at(-1).x < width - 60 * s && k < 24; k += 1) {
    const a = gears.at(-1), z = teeth[k % teeth.length];
    let way = turns[k % turns.length];
    const far = (M * (a.z + z)) / 2, r = (M * z) / 2;
    const y = a.y + Math.sin(way) * far;
    if (y - r < box.top + 40 * s) way = Math.abs(way); else if (y + r > belt - 96 * s) way = -Math.abs(way);
    // Passt die Phase: Ist bei a am Berührpunkt ein Zahn, muss hier eine Lücke sein.
    const u = ((way - a.a0) * a.z) / 6.28319;
    gears.push({ z, x: a.x + Math.cos(way) * far, y: a.y + Math.sin(way) * far, a0: way + Math.PI - ((0.5 - u) * 6.28319) / z, ratio: (-a.ratio * a.z) / z, tone: (k % 3) + 1 });
  }
  for (const g of gears) g.path = gearPath(g.z, M);
  const drive = gears.filter((g) => g.y < belt - 60 * s).reduce((a, b) => (Math.abs(b.x - press) < Math.abs(a.x - press) ? b : a));
  const STEP = 104 * s, SIZE = 38 * s;
  let turn = 0, run = 0, spin = 0, hit = 0;
  world.on("pumpe", () => { spin += 0.03; });
  const phase = () => (turn * drive.ratio) / 6.28319;

  return {
    top: box.top, bottom: box.bottom,
    paint(ctx) {
      ctx.fillStyle = ink["metal-3"];
      ctx.fillRect(0, belt + 8 * s, width, 5 * s);
      for (let x = 30 * s; x < width; x += 150 * s) ctx.fillRect(x, belt, 8 * s, box.bottom - belt);
    },
    step(dt) {
      const near = world.pointer && gears.find((g) => Math.hypot(world.pointer.x - g.x, world.pointer.y - g.y) < (g.z * M) / 2);
      spin += ((near ? 0.035 : 0.012) * weather.power - spin) * 0.03 * dt;
      turn += spin * dt; run += spin * 95 * s * dt;
      const down = Math.max(0, Math.sin(phase() * 6.283));
      if (down > 0.97 && hit < 0.5) hit = 1; else if (down < 0.3) hit = 0;
      world.pump = spin / 0.012;
    },
    draw(ctx) {
      for (const g of gears) {
        ctx.save();
        ctx.translate(g.x, g.y); ctx.rotate(g.a0 + turn * g.ratio);
        ctx.fillStyle = ink[`metal-${g.tone}`]; ctx.fill(g.path, "evenodd");
        ctx.restore();
        ctx.fillStyle = ink["metal-4"]; ctx.beginPath(); ctx.arc(g.x, g.y, 5 * s, 0, 7); ctx.fill();
      }
      // Kurbel am Rad, Stange, Stempel
      const down = (0.5 + 0.5 * Math.sin(phase() * 6.283)) ** 2, head = belt - SIZE - 40 * s + 38 * s * down, a = phase() * 6.283, r = Math.min(26 * s, drive.z * M * 0.3);
      ctx.strokeStyle = ink["metal-4"]; ctx.lineWidth = 7 * s; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(drive.x + Math.cos(a) * r, drive.y + Math.sin(a) * r); ctx.lineTo(press, head - 34 * s); ctx.lineTo(press, head); ctx.stroke();
      ctx.fillStyle = ink["metal-4"]; ctx.beginPath(); ctx.arc(drive.x + Math.cos(a) * r, drive.y + Math.sin(a) * r, 6.5 * s, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.roundRect(press - 30 * s, head - 12 * s, 60 * s, 12 * s, 3 * s); ctx.fill();
      // Band mit Paketen: links vom Stempel ungeprüft, rechts mit Haken
      ctx.fillStyle = ink["metal-4"]; ctx.fillRect(0, belt, width, 9 * s);
      ctx.fillStyle = ink["metal-1"];
      ctx.beginPath();
      for (let x = (run % (26 * s)) - 26 * s; x < width; x += 26 * s) ctx.rect(x, belt + 3 * s, 13 * s, 3 * s);
      ctx.fill();
      for (let x = (run % STEP) - STEP; x < width + STEP; x += STEP) {
        const ok = x > press - SIZE / 2, bad = !ok && Math.floor((x - run) / STEP) % 4 === 0;
        ctx.fillStyle = ok ? ink["box-2"] : ink.box;
        ctx.beginPath(); ctx.roundRect(x - SIZE / 2, belt - SIZE, SIZE, SIZE, 5 * s); ctx.fill();
        ctx.strokeStyle = ok ? ink["box-3"] : ink["metal-4"]; ctx.lineWidth = 3.4 * s; ctx.lineJoin = "round";
        ctx.beginPath();
        if (ok) { ctx.moveTo(x - 9 * s, belt - SIZE / 2); ctx.lineTo(x - 2 * s, belt - SIZE / 2 + 7 * s); ctx.lineTo(x + 10 * s, belt - SIZE / 2 - 8 * s); }
        else { ctx.moveTo(x - 8 * s, belt - SIZE / 2); ctx.lineTo(x + (bad ? 2 : 8) * s, belt - SIZE / 2); }
        ctx.stroke();
      }
    },
    poke(x, y) {
      if (!gears.some((g) => Math.hypot(x - g.x, y - g.y) < (g.z * M) / 2)) return false;
      spin += 0.05 + 0.02 * random(); emit("pumpe");
      return true;
    },
  };
}
machine.scene = "machine";

function gearPath(z, m) {
  const r = (z * m) / 2, outer = r + m * 0.92, inner = r - m * 1.1, path = new Path2D(), at = (a, d) => [Math.cos(a) * d, Math.sin(a) * d], p = 6.28319 / z;
  for (let k = 0; k < z; k += 1) for (const [a, d] of [[-0.29, inner], [-0.15, outer], [0.15, outer], [0.29, inner]]) path.lineTo(...at((k + a) * p, d));
  path.closePath();
  // Große Räder haben Speichen, kleine nur ein paar Löcher.
  const hub = m * 2.6, rim = inner - m * 1.5, arms = z > 30 ? 6 : z > 22 ? 5 : 0;
  for (let k = 0; k < arms; k += 1) {
    const a = (k / arms) * 6.28319, b = ((k + 1) / arms) * 6.28319, w = m * 0.75;
    path.moveTo(...at(a + w / rim, rim)); path.arc(0, 0, rim, a + w / rim, b - w / rim); path.arc(0, 0, hub, b - w / hub, a + w / hub, true); path.closePath();
  }
  return path;
}
