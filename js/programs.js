import { distances, downhill, nearestFree, route } from "./grid.js";

// Ein Programm bekommt einen Raum: { cols, rows, solid, view(), pointer() }, alles in Zellen.
// Es liefert update(dt), draw(pen) und say() für die Zeile unter der Überschrift.

const rand = (a, b) => a + Math.random() * (b - a);
const fmt = (v) => v.toLocaleString("de-DE");

function freeInView({ cols, rows, solid, view }) {
  const [top, bottom] = view();
  for (let tries = 0; tries < 80; tries++) {
    const i = Math.floor(rand(Math.max(0, top), Math.min(rows, bottom))) * cols + Math.floor(rand(0, cols));
    if (solid[i] === 0) return i;
  }
  return solid.indexOf(0);
}

// Drei Regeln nach Craig Reynolds (1987): Abstand halten, gleiche Richtung, zusammenbleiben.
export function flock(room, count = room.cols > 40 ? 90 : 36) {
  const { cols, rows, solid, view, pointer } = room;
  const heat = new Float32Array(cols * rows);
  const birds = [];
  let goal = -1, field = null, timer = 0;

  const aim = (dt) => {
    const p = pointer();
    let next = p ? nearestFree(solid, cols, Math.floor(p.x), Math.floor(p.y)) : goal;
    if (!p && (timer -= dt) <= 0) { timer = 4; next = freeInView(room); }
    if (next < 0 || next === goal) return;
    goal = next;
    field = distances(solid, cols, [goal]);
  };
  const place = (b) => {
    const i = freeInView(room);
    b.x = (i % cols) + 0.5; b.y = Math.floor(i / cols) + 0.5;
    b.vx = rand(-4, 4); b.vy = rand(-4, 4);
  };
  for (let k = 0; k < count; k++) { const b = {}; place(b); birds.push(b); }

  return {
    update(dt) {
      aim(dt);
      if (!field) return;
      const [top, bottom] = view();
      for (let i = 0; i < heat.length; i++) if (heat[i]) heat[i] = heat[i] > 0.02 ? heat[i] * Math.exp(-dt * 5) : 0;
      for (const b of birds) {
        const i = Math.floor(b.y) * cols + Math.floor(b.x);
        if (solid[i] !== 0 || field[i] < 0 || b.y < top - 14 || b.y > bottom + 14) { place(b); continue; }
        let ax = 0, ay = 0, n = 0, mx = 0, my = 0, px = 0, py = 0;
        for (const o of birds) {
          const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy);
          if (o === b || d > 4) continue;
          n++; mx += o.vx; my += o.vy; px -= dx; py -= dy;
          if (d < 1.1) { ax += (dx / (d || 1)) * 60 * (1.1 - d); ay += (dy / (d || 1)) * 60 * (1.1 - d); }
        }
        if (n) { ax += (mx / n - b.vx) * 3 + (px / n) * 4; ay += (my / n - b.vy) * 3 + (py / n) * 4; }
        if (field[i] > 4) {
          const next = downhill(field, cols, i);
          ax += ((next % cols) + 0.5 - b.x) * 34; ay += (Math.floor(next / cols) + 0.5 - b.y) * 34;
        } else { ax -= b.vy * 2.4; ay += b.vx * 2.4; } // am Ziel kreisen
        b.vx += ax * dt; b.vy += ay * dt;
        const speed = Math.hypot(b.vx, b.vy) || 1, fit = Math.max(5, Math.min(12, speed)) / speed;
        b.vx *= fit; b.vy *= fit;
        const free = (x, y) => x > 0 && y > 0 && x < cols && y < rows && !solid[Math.floor(y) * cols + Math.floor(x)];
        if (free(b.x + b.vx * dt, b.y)) b.x += b.vx * dt; else b.vx *= -0.6;
        if (free(b.x, b.y + b.vy * dt)) b.y += b.vy * dt; else b.vy *= -0.6;
        heat[Math.floor(b.y) * cols + Math.floor(b.x)] = 1;
      }
    },
    draw(pen) {
      pen.cells(heat, 0.26);
      for (const b of birds) pen.dot(b.x, b.y, 0.26);
    },
    say: () => `${count} Punkte ohne Anführer. Sie folgen deinem Zeiger und fliegen um den Text herum.`,
    stat: () => `${count} Punkte · Trennung, Richtung, Zusammenhalt`,
  };
}

// Pakete laufen auf dem kürzesten Weg zur Karte, auf die gezeigt wird.
export function packets(room) {
  const { cols, solid, view, targets, active } = room;
  const count = cols > 40 ? 16 : 7;
  let target = null, field = null, arrived = 0;
  const spawn = () => ({ i: freeInView(room), step: 0, t: rand(0, 1), speed: rand(12, 20), trail: [] });
  const list = Array.from({ length: count }, spawn);
  return {
    update(dt) {
      const [top, bottom] = view(), mid = (top + bottom) / 2;
      const off = (t) => Math.abs((t.top + t.bottom) / 2 - mid) + Math.abs(t.left) * 0.01;
      const next = targets.find((t) => t.el === active()) ?? [...targets].sort((a, b) => off(a) - off(b))[0];
      if (next && next !== target) {
        target?.el.classList.remove("is-target");
        target = next;
        target.el.classList.add("is-target");
        field = distances(solid, cols, target.border);
      }
      if (!field) return;
      list.forEach((p, k) => {
        p.t += dt * p.speed;
        while (p.t >= 1) {
          p.t -= 1;
          p.trail.unshift(p.i);
          if (p.trail.length > 9) p.trail.pop();
          if (field[p.i] <= 0) { if (field[p.i] === 0) arrived++; list[k] = spawn(); return; }
          const to = downhill(field, cols, p.i, p.step);
          p.step = to - p.i;
          p.i = to;
        }
      });
    },
    draw(pen) {
      for (const p of list) {
        p.trail.forEach((i, k) => pen.cell(i, 0.42 * (1 - k / 9)));
        pen.cell(p.i, 1);
      }
    },
    say: () => `Zeig auf eine Karte, dann suchen alle Pakete den kürzesten Weg dorthin. ${fmt(arrived)} angekommen.`,
  };
}

// Conways Spiel des Lebens. Die Startmuster sind die Wochen aus dem echten Commit-Kalender.
export function life(room) {
  const { cols, rows, solid } = room;
  let cur = new Uint8Array(cols * rows), next = new Uint8Array(cols * rows);
  const heat = new Float32Array(cols * rows);
  let gen = 0, clock = 0, timer = 0, pop = 0;
  const seed = () => {
    const cells = room.commits();
    if (!cells.length) return;
    const at = freeInView(room), flip = Math.random() < 0.5 ? -1 : 1;
    for (const [w, d] of cells) {
      const x = (at % cols) + w * flip, y = Math.floor(at / cols) + d;
      if (x >= 0 && x < cols && y < rows && !solid[y * cols + x]) { cur[y * cols + x] = 1; heat[y * cols + x] = 1; }
    }
  };
  const step = () => {
    pop = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if ((dx || dy) && nx >= 0 && nx < cols && ny >= 0 && ny < rows) n += cur[ny * cols + nx];
        }
        next[i] = !solid[i] && (n === 3 || (cur[i] && n === 2)) ? 1 : 0;
        if (next[i]) { pop++; if (!cur[i]) heat[i] = 1; }
      }
    }
    [cur, next] = [next, cur];
    gen++;
  };
  return {
    update(dt) {
      for (let i = 0; i < heat.length; i++) if (heat[i]) heat[i] = heat[i] > 0.02 ? heat[i] * Math.exp(-dt * 2.5) : 0;
      if ((timer -= dt) <= 0) { timer = 0.9; seed(); }
      if ((clock += dt) > 0.14) { clock = 0; step(); }
    },
    draw(pen) { pen.cells(heat, 0.55, cur, 0.22); },
    say: () => `Gestartet mit dem Muster meiner echten Commits. Generation ${fmt(gen)}, ${fmt(pop)} Zellen leben.`,
  };
}

// Ein Zug je Abschnitt der Strecke. Er hält an jeder Karte und lässt dem Vordermann Abstand.
export function train(room) {
  const { cols, solid, targets } = room;
  const track = [], stops = [];
  targets.forEach((t, k) => {
    const to = targets[(k + 1) % targets.length];
    stops.push({ at: track.length, el: t.el, name: t.name });
    const leg = route(solid, cols, t.halt, to.halt);
    track.push(...leg.slice(0, -1));
  });
  const length = track.length, WAGONS = 5, SPACE = 1.35;
  const trains = length < 20 ? [] : Array.from({ length: cols > 40 ? 3 : 2 }, (_, k, all = cols > 40 ? 3 : 2) => ({ s: (k * length) / all, wait: 0, next: 0 }));
  for (const t of trains) { t.next = stops.findIndex((h) => h.at > t.s); if (t.next < 0) t.next = 0; }
  const at = (s) => {
    const p = ((s % length) + length) % length, i = track[Math.floor(p)], j = track[(Math.floor(p) + 1) % length], f = p % 1;
    const x = i % cols, y = Math.floor(i / cols);
    return [x + 0.5 + ((j % cols) - x) * f, y + 0.5 + (Math.floor(j / cols) - y) * f];
  };
  return {
    update(dt) {
      for (const t of trains) {
        if (t.wait > 0) {
          if ((t.wait -= dt) <= 0) stops[t.next].el.classList.remove("is-target"), t.next = (t.next + 1) % stops.length;
          continue;
        }
        const ahead = Math.min(...trains.filter((o) => o !== t).map((o) => (o.s - t.s + length) % length));
        if (ahead < WAGONS * SPACE + 6) continue;
        const go = dt * 9, left = (stops[t.next].at - t.s + length) % length;
        if (left <= go) { t.s = stops[t.next].at; t.wait = 1.4; stops[t.next].el.classList.add("is-target"); } else t.s = (t.s + go) % length;
      }
    },
    draw(pen) {
      if (!trains.length) return;
      pen.rail(track);
      for (const h of stops) pen.ring(...at(h.at));
      for (const t of trains) for (let k = 0; k < WAGONS; k++) pen.wagon(at(t.s - k * SPACE), at(t.s - k * SPACE + 0.2), k === 0);
    },
    say: () => (trains[0] ? `Er hält an jeder Karte. ${trains[0].wait > 0 ? "Gerade" : "Nächster Halt"}: ${stops[trains[0].next].name}.` : ""),
  };
}

// Tiefensuche gräbt Gänge um die Karten. Danach zeigt eine Breitensuche den Weg zum Zeiger.
export function maze(room) {
  const { cols, rows, solid, pointer } = room;
  const wall = new Uint8Array(cols * rows).fill(1), heat = new Float32Array(cols * rows);
  const open = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && !solid[y * cols + x] && wall[y * cols + x];
  const todo = [];
  for (let y = 0; y < rows; y += 2) for (let x = 0; x < cols; x += 2) if (!solid[y * cols + x]) todo.push(y * cols + x);
  const rate = todo.length / 5;
  let stack = [], entry = -1, clock = 0, dug = 0, goal = -1, path = [];
  const dig = (i) => { wall[i] = 0; heat[i] = 1; dug++; };
  const step = () => {
    if (!stack.length) {
      while (todo.length && !wall[todo[0]]) todo.shift();
      if (!todo.length) return;
      if (entry < 0) entry = todo[0];
      dig(todo[0]);
      stack = [todo[0]];
    }
    const i = stack.at(-1), x = i % cols, y = Math.floor(i / cols);
    const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => open(x + dx, y + dy) && open(x + dx * 2, y + dy * 2));
    if (!ways.length) { stack.pop(); return; }
    const [dx, dy] = ways[Math.floor(Math.random() * ways.length)];
    dig(i + dx + dy * cols);
    dig(i + (dx + dy * cols) * 2);
    stack.push(i + (dx + dy * cols) * 2);
  };
  return {
    update(dt) {
      for (let i = 0; i < heat.length; i++) if (heat[i]) heat[i] = heat[i] > 0.02 ? heat[i] * Math.exp(-dt * 2) : 0;
      clock += dt * rate * 2;
      while (clock >= 1) { clock--; step(); }
      if (stack.length || todo.length || entry < 0) return;
      const p = pointer();
      const to = p ? nearestFree(wall, cols, Math.floor(p.x), Math.floor(p.y)) : wall.lastIndexOf(0);
      if (to < 0 || to === goal) return;
      goal = to;
      path = route(wall, cols, entry, goal);
    },
    draw(pen) {
      pen.cells(heat, 0.5, wall, 0, 0.13);
      path.forEach((i) => pen.cell(i, 0.6));
      if (stack.length) pen.cell(stack.at(-1), 1);
      if (goal >= 0) pen.cell(goal, 1);
    },
    say: () => (path.length ? `Beweg den Zeiger: Der kürzeste Weg vom Eingang bis dorthin hat ${fmt(path.length)} Zellen.` : `Tiefensuche gräbt sich um die Karten, ${fmt(dug)} Zellen bisher.`),
  };
}

// Jeder Klick ist ein Start der Breitensuche. Die Welle läuft um den Text, statt durch ihn hindurch.
export function wave(room) {
  const { cols, solid } = room;
  const waves = [];
  let timer = 0, count = 0;
  const start = (i) => { if (i >= 0) { waves.push({ dist: distances(solid, cols, [i]), r: 0 }); count++; if (waves.length > 4) waves.shift(); } };
  return {
    hit: (x, y) => { timer = 6; start(nearestFree(solid, cols, Math.floor(x), Math.floor(y))); },
    update(dt) {
      if ((timer -= dt) <= 0) { timer = 4; start(freeInView(room)); }
      for (const w of waves) w.r += dt * 20;
      if (waves[0]?.r > 110) waves.shift();
    },
    draw(pen) {
      for (const { dist, r } of waves) {
        pen.each((i) => {
          const back = r - dist[i];
          if (dist[i] >= 0 && back >= 0 && back < 7) pen.cell(i, (1 - back / 7) * 0.7 * Math.max(0, 1 - r / 110));
        });
      }
    },
    say: () => `Klick irgendwohin. ${fmt(count)} ${count === 1 ? "Welle" : "Wellen"} bisher.`,
  };
}
