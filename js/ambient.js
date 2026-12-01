import { $, $$, clamp, finePointer, h, reducedMotion } from "./util.js";

const GAP = 34;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const SCENE_OF = { ich: "constellation", projekte: "packets", aktivitaet: "rain", automation: "flow", ueber: "tokens", kontakt: "ripples", quellen: "tokens" };
const TOKENS = ["{ }", "</>", "=>", "λ", "∑", "fn()", "const", "if", "0x1F", "git push", "npm run", "&&", "[ ]", "#", "∞", "async", "null", "true", "404", "π", "!=", "++", "::", "yield", "≈"];

function parseColor(str) {
  const nums = (str.match(/[\d.]+/g) || []).map(Number);
  if (str.startsWith("color(")) return nums.slice(0, 3).map((v) => Math.round(v * 255));
  return nums.length >= 3 ? nums.slice(0, 3) : [61, 139, 255];
}
const rand = (a, b) => a + Math.random() * (b - a);
const wrap = (v, min, max) => { const span = max - min; return ((((v - min) % span) + span) % span) + min; };

export function initAmbient({ tickerWords = [] } = {}) {
  initSectionDecor();
  initTicker(tickerWords);

  const canvas = h("canvas", { class: "ambient", "aria-hidden": "true" });
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, dpr = 1, small = false;
  let accent = [61, 139, 255], ink = [230, 237, 247], light = false;
  let pointer = null, raf = 0, last = 0, acc = 0, lastScroll = scrollY, boost = 0, scrollDelta = 0;
  let opacity = 0, active = null;
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

  const scenes = {
    constellation: (() => {
      let nodes = [];
      return {
        init() {
          nodes = Array.from({ length: small ? 28 : 60 }, () => ({ x: rand(0, W), y: rand(0, H), vx: rand(-14, 14), vy: rand(-10, 10), r: rand(1.2, 2.6) }));
        },
        step(dt) {
          for (const n of nodes) {
            if (pointer) {
              const dx = pointer.x - n.x, dy = pointer.y - n.y, d = Math.hypot(dx, dy);
              if (d < 220 && d > 1) { n.vx += (dx / d) * 9 * dt; n.vy += (dy / d) * 9 * dt; }
            }
            n.vx = clamp(n.vx, -26, 26); n.vy = clamp(n.vy, -26, 26);
            n.x += n.vx * dt; n.y += n.vy * dt - scrollDelta * 0.25;
            n.x = wrap(n.x, -20, W + 20);
            n.y = wrap(n.y, -20, H + 20);
          }
        },
        draw(a) {
          const D = small ? 120 : 150;
          ctx.lineWidth = 1;
          for (let i = 0; i < nodes.length; i++) {
            const p = nodes[i];
            for (let j = i + 1; j < nodes.length; j++) {
              const q = nodes[j], d = Math.hypot(p.x - q.x, p.y - q.y);
              if (d > D) continue;
              ctx.strokeStyle = rgba(accent, (1 - d / D) * 0.55 * a);
              ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
            }
            if (pointer) {
              const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
              if (d < 200) {
                ctx.strokeStyle = rgba(accent, (1 - d / 200) * 0.55 * a);
                ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
              }
            }
          }
          for (const n of nodes) {
            ctx.fillStyle = rgba(accent, 0.9 * a);
            ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
          }
        },
      };
    })(),

    packets: (() => {
      let packets = [];
      const shift = () => scrollY * 0.3;
      const spawn = () => {
        const off = shift();
        return { x: Math.floor(Math.random() * (W / GAP + 1)), y: Math.floor((Math.random() * H + off) / GAP), d: (Math.random() * 4) | 0, t: Math.random(), speed: rand(1.8, 4), trail: [], life: rand(6, 16) };
      };
      return {
        init() { packets = Array.from({ length: small ? 10 : 22 }, spawn); },
        step(dt) {
          const off = shift();
          const top = Math.floor(off / GAP) - 2, bottom = Math.ceil((off + H) / GAP) + 2, right = Math.ceil(W / GAP) + 2;
          packets.forEach((p, k) => {
            p.life -= dt;
            p.t += dt * p.speed * (1 + boost);
            while (p.t >= 1) {
              p.t -= 1;
              p.trail.unshift([p.x, p.y]);
              if (p.trail.length > 8) p.trail.pop();
              p.x += DIRS[p.d][0]; p.y += DIRS[p.d][1];
              const r = Math.random();
              if (r < 0.18) p.d = (p.d + 1) % 4; else if (r < 0.36) p.d = (p.d + 3) % 4;
            }
            if (p.life <= 0 || p.x < -2 || p.x > right || p.y < top || p.y > bottom) packets[k] = spawn();
          });
        },
        draw(a) {
          const off = shift();
          ctx.lineCap = "round";
          for (const p of packets) {
            const fade = Math.min(1, p.life / 1.5) * a;
            const hx = (p.x + DIRS[p.d][0] * p.t) * GAP, hy = (p.y + DIRS[p.d][1] * p.t) * GAP - off;
            let px = hx, py = hy;
            p.trail.forEach(([tx, ty], i) => {
              const x = tx * GAP, y = ty * GAP - off;
              ctx.strokeStyle = rgba(accent, (1 - i / p.trail.length) * 0.5 * fade);
              ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
              px = x; py = y;
            });
            ctx.fillStyle = rgba(accent, 0.95 * fade);
            ctx.shadowColor = rgba(accent, 1); ctx.shadowBlur = 12;
            ctx.fillRect(hx - 2.5, hy - 2.5, 5, 5);
            ctx.shadowBlur = 0;
          }
        },
      };
    })(),

    rain: (() => {
      let drops = [];
      const SIZE = 14;
      const glyph = () => (Math.random() < 0.85 ? (Math.random() < 0.5 ? "0" : "1") : "0123456789ABCDEF"[(Math.random() * 16) | 0]);
      const spawn = (initial) => {
        const len = (rand(7, 16)) | 0;
        return { x: Math.round(rand(0, W) / 26) * 26 + 6, y: initial ? rand(-H, H) : rand(-H * 0.6, -40), speed: rand(45, 110), len, chars: Array.from({ length: len }, glyph) };
      };
      return {
        init() { drops = Array.from({ length: small ? 12 : 30 }, () => spawn(true)); },
        step(dt) {
          drops.forEach((d, k) => {
            d.y += d.speed * dt * (1 + boost * 0.6) - scrollDelta * 0.2;
            if (Math.random() < dt * 4) d.chars[(Math.random() * d.len) | 0] = glyph();
            if (d.y - d.len * SIZE > H + 20 || d.y < -H) drops[k] = spawn(false);
          });
        },
        draw(a) {
          ctx.font = `600 ${SIZE - 1}px ui-monospace, Consolas, monospace`;
          ctx.textAlign = "center";
          for (const d of drops) {
            for (let i = 0; i < d.len; i++) {
              const y = d.y - i * SIZE;
              if (y < -SIZE || y > H + SIZE) continue;
              const t = 1 - i / d.len;
              ctx.fillStyle = i === 0 ? rgba(ink, 0.75 * a) : rgba(accent, t * 0.55 * a);
              ctx.fillText(d.chars[i], d.x, y);
            }
          }
        },
      };
    })(),

    flow: (() => {
      let lanes = 0, cols = 0, spacing = 220, xs = [], ys = [], pulses = [], heat = new Map(), timer = 0;
      const key = (c, l, dl) => `${c}:${l}:${dl}`;
      const spawn = () => ({ c: -1, l: (Math.random() * lanes) | 0, dl: 0, t: Math.random() * 0.3, speed: rand(0.9, 1.6) });
      return {
        init() {
          lanes = small ? 4 : 5;
          spacing = small ? 150 : 210;
          cols = Math.ceil(W / spacing) + 2;
          xs = Array.from({ length: cols + 1 }, (_, c) => c * spacing - spacing * 0.5);
          ys = Array.from({ length: lanes }, (_, l) => H * (0.16 + (0.7 * l) / Math.max(1, lanes - 1)));
          pulses = Array.from({ length: small ? 4 : 7 }, spawn);
          heat = new Map();
        },
        step(dt) {
          for (const [k, v] of heat) { const nv = v - dt * 0.9; if (nv <= 0) heat.delete(k); else heat.set(k, nv); }
          if ((timer -= dt) <= 0) { timer = rand(0.5, 1.4); if (pulses.length < (small ? 7 : 12)) pulses.push(spawn()); }
          pulses = pulses.filter((p) => {
            p.t += dt * p.speed * (1 + boost * 0.5);
            while (p.t >= 1) {
              p.t -= 1;
              heat.set(key(p.c, p.l, p.dl), 1);
              p.l += p.dl; p.c += 1;
              heat.set(`n:${p.c}:${p.l}`, 1);
              const r = Math.random();
              p.dl = r < 0.16 && p.l > 0 ? -1 : r < 0.32 && p.l < lanes - 1 ? 1 : 0;
              if (p.c >= cols) return false;
            }
            return true;
          });
        },
        draw(a) {
          ctx.lineWidth = 1.5;
          for (let l = 0; l < lanes; l++) {
            ctx.strokeStyle = rgba(accent, 0.16 * a);
            ctx.beginPath(); ctx.moveTo(0, ys[l]); ctx.lineTo(W, ys[l]); ctx.stroke();
          }
          for (const [k, v] of heat) {
            if (k.startsWith("n:")) continue;
            const [c, l, dl] = k.split(":").map(Number);
            if (!dl || c < 0) continue;
            ctx.strokeStyle = rgba(accent, v * 0.45 * a);
            ctx.beginPath(); ctx.moveTo(xs[c + 1] ?? 0, ys[l]); ctx.lineTo(xs[c + 2] ?? W, ys[l + dl]); ctx.stroke();
          }
          for (let c = 0; c < cols; c++) {
            for (let l = 0; l < lanes; l++) {
              const v = heat.get(`n:${c}:${l}`) || 0;
              const x = xs[c + 1], y = ys[l];
              ctx.strokeStyle = rgba(accent, (0.28 + v * 0.6) * a);
              ctx.fillStyle = rgba(accent, v * 0.35 * a);
              ctx.beginPath();
              if (ctx.roundRect) ctx.roundRect(x - 7, y - 7, 14, 14, 4);
              else ctx.rect(x - 7, y - 7, 14, 14);
              ctx.fill(); ctx.stroke();
            }
          }
          for (const p of pulses) {
            const x0 = xs[p.c + 1] ?? -spacing, y0 = ys[p.l];
            const x1 = xs[p.c + 2] ?? W + spacing, y1 = ys[p.l + p.dl];
            const x = x0 + (x1 - x0) * p.t, y = y0 + (y1 - y0) * p.t;
            const grad = ctx.createLinearGradient(x - 70, y, x, y);
            grad.addColorStop(0, rgba(accent, 0));
            grad.addColorStop(1, rgba(accent, 0.8 * a));
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2.5;
            const back = Math.max(0, p.t - 0.35);
            ctx.beginPath(); ctx.moveTo(x0 + (x1 - x0) * back, y0 + (y1 - y0) * back); ctx.lineTo(x, y); ctx.stroke();
            ctx.fillStyle = rgba(ink, 0.9 * a);
            ctx.shadowColor = rgba(accent, 1); ctx.shadowBlur = 14;
            ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
          }
        },
      };
    })(),

    tokens: (() => {
      let items = [];
      const spawn = (initial) => ({
        text: TOKENS[(Math.random() * TOKENS.length) | 0], x: rand(0, W), y: initial ? rand(0, H) : H + rand(20, 120),
        vy: rand(-22, -8), size: rand(12, 30), rot: rand(-0.4, 0.4), vr: rand(-0.12, 0.12), alpha: rand(0.12, 0.3),
      });
      return {
        init() { items = Array.from({ length: small ? 14 : 30 }, () => spawn(true)); },
        step(dt) {
          items.forEach((t, k) => {
            t.y += t.vy * dt - scrollDelta * 0.3; t.rot += t.vr * dt;
            if (t.y < -60) items[k] = spawn(false);
            else if (t.y > H + 140) t.y = wrap(t.y, -40, H + 140);
          });
        },
        draw(a) {
          ctx.textAlign = "center";
          for (const t of items) {
            ctx.save();
            ctx.translate(t.x, t.y); ctx.rotate(t.rot);
            ctx.font = `600 ${t.size}px ui-monospace, Consolas, monospace`;
            ctx.fillStyle = rgba(t.size > 22 ? accent : ink, t.alpha * a);
            ctx.fillText(t.text, 0, 0);
            ctx.restore();
          }
        },
      };
    })(),

    ripples: (() => {
      let rings = [], timer = 0;
      const center = () => {
        const r = $("#kontakt-title")?.getBoundingClientRect();
        return r && r.bottom > -200 && r.top < H + 200 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: W / 2, y: H / 2 };
      };
      return {
        init() { rings = [0.15, 0.45, 0.75].map((p) => ({ p })); },
        step(dt) {
          for (const r of rings) r.p += dt * 0.12;
          rings = rings.filter((r) => r.p < 1);
          if ((timer -= dt) <= 0) { timer = 2.2; rings.push({ p: 0 }); }
        },
        draw(a) {
          const c = center(), max = Math.hypot(W, H) * 0.6;
          ctx.lineWidth = 1.5;
          for (const r of rings) {
            const rad = r.p * max;
            ctx.strokeStyle = rgba(accent, (1 - r.p) * 0.45 * a);
            ctx.beginPath(); ctx.arc(c.x, c.y, rad, 0, Math.PI * 2); ctx.stroke();
            for (let k = 0; k < 3; k++) {
              const ang = r.p * 4 + k * 2.1;
              ctx.fillStyle = rgba(accent, (1 - r.p) * 0.8 * a);
              ctx.beginPath(); ctx.arc(c.x + Math.cos(ang) * rad, c.y + Math.sin(ang) * rad, 2.5, 0, Math.PI * 2); ctx.fill();
            }
          }
        },
      };
    })(),
  };
  const mix = Object.fromEntries(Object.keys(scenes).map((k) => [k, 0]));

  function readColors() {
    const probe = h("span", { hidden: true });
    document.body.append(probe);
    probe.style.color = "var(--accent)";
    accent = parseColor(getComputedStyle(probe).color);
    probe.style.color = "var(--fg)";
    ink = parseColor(getComputedStyle(probe).color);
    probe.remove();
    light = document.documentElement.dataset.theme === "light";
  }
  function resize() {
    W = innerWidth; H = innerHeight;
    small = W < 700;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const s of Object.values(scenes)) s.init();
  }

  const sections = $$("main > section[id]");
  function findActive() {
    const mid = innerHeight * 0.5;
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) return SCENE_OF[s.id] || null;
    }
    return null;
  }

  function drawGrid() {
    const off = scrollY * 0.3;
    const oy = -(off % GAP);
    const base = light ? 0.13 : 0.1;
    for (let y = oy; y < H + GAP; y += GAP) {
      for (let x = 0; x < W + GAP; x += GAP) {
        let a = base;
        if (pointer) {
          const d = Math.hypot(x - pointer.x, y - pointer.y);
          if (d < 260) a += (1 - d / 260) ** 2 * (light ? 0.4 : 0.5);
        }
        ctx.fillStyle = rgba(ink, a);
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawGrid();
    for (const [name, scene] of Object.entries(scenes)) if (mix[name] > 0.01) scene.draw(mix[name]);
  }

  const running = () => opacity > 0.01 && !document.hidden;

  function frame(now) {
    raf = 0;
    if (!running() || reducedMotion()) return;
    const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
    last = now;
    acc += dt;
    if (acc >= 1 / 30) {
      const rawDelta = scrollY - lastScroll;
      lastScroll = scrollY;
      scrollDelta = Math.abs(rawDelta) > 120 ? 0 : rawDelta;
      boost = Math.max(boost * Math.exp(-acc * 3), Math.min(3, Math.abs(scrollDelta) / 30));
      active = findActive();
      for (const name of Object.keys(scenes)) {
        const target = name === active ? 1 : 0;
        mix[name] += (target - mix[name]) * Math.min(1, acc * 2.5);
        if (mix[name] > 0.01 || target) scenes[name].step(acc);
      }
      draw();
      acc = 0;
    }
    raf = requestAnimationFrame(frame);
  }

  function wake() {
    opacity = clamp((scrollY - innerHeight * 0.45) / (innerHeight * 0.4), 0, 1);
    canvas.style.opacity = String(opacity);
    if (!running()) return;
    if (reducedMotion()) {
      active = findActive();
      for (const name of Object.keys(mix)) mix[name] = name === active ? 1 : 0;
      draw();
      return;
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", () => { resize(); wake(); });
  document.addEventListener("visibilitychange", wake);
  document.addEventListener("pf:motion", wake);
  const recolor = () => { readColors(); if (running()) draw(); };
  document.addEventListener("pf:theme", recolor);
  document.addEventListener("pf:accent", recolor);
  if (finePointer.matches) {
    addEventListener("pointermove", (event) => {
      pointer = { x: event.clientX, y: event.clientY };
      if (reducedMotion() && running()) draw();
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { pointer = null; });
  }

  readColors();
  resize();
  wake();
}

function initSectionDecor() {
  $$("main > .section").forEach((section, k) => {
    section.prepend(h("span", { class: `section-orb section-orb--${k % 2 ? "left" : "right"}`, "aria-hidden": "true", "data-depth": "0.12" }));
    const num = $(".kicker span", section)?.textContent?.trim();
    if (!num || !/^\d+$/.test(num)) return;
    section.prepend(h("span", { class: "section-num", "aria-hidden": "true", "data-depth": "0.22" }, num));
  });
}

function initTicker(words) {
  const host = $("#ticker");
  if (!host || !words.length) return;
  const band = (cls) => {
    const items = words.flatMap((w) => [h("span", {}, w), h("i", { "aria-hidden": "true" }, "✦")]);
    return h("div", { class: `ticker__band ${cls}` }, h("div", { class: "ticker__track" }, items, items.map((n) => n.cloneNode(true))));
  };
  host.replaceChildren(band("ticker__band--back"), band("ticker__band--front"));
}
