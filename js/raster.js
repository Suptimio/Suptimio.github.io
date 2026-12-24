import { $$, h, on, reducedMotion } from "./util.js";
import { flock, life, maze, packets, train, wave } from "./programs.js";

// Das Raster aus dem Intro läuft unter der ganzen Seite weiter. Karten und Texte sind darin Wände.
const PROGRAMS = {
  ich: { name: "Schwarm", make: flock },
  projekte: { name: "Breitensuche", make: packets, targets: ".card" },
  aktivitaet: { name: "Game of Life", make: life },
  automation: { name: "Zug", make: train, targets: ".auto > .panel, .flow, .auto-example" },
  ueber: { name: "Labyrinth", make: maze },
  kontakt: { name: "Wellenfront", make: wave },
};
const SOLID = ".section-head > *, .prose, .facts, .about__actions, .terminal, .sub-title, .timeline, .two-col .muted, .skill-group, .filters, .filter-note, .card, .panel, .auto-example, .feature, .shortcuts, .eggs, .egg-counter, .activity__foot, .contact__inner > *";
const BOX = ".card, .panel, .auto-example, .feature, .terminal";
const MARGIN = 320; // so weit ragt die Zeichenfläche oben und unten über das Fenster hinaus

export function initRaster() {
  const main = document.querySelector("main");
  const canvas = h("canvas", { class: "raster", "aria-hidden": "true" });
  main.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const root = document.documentElement;
  let W = 0, H = 0, C = 22, ox = 0, top = 0, accent = "", ink = "", ground = "";
  let raf = 0, last = 0, sayTimer = 0, mouse = null, hovered = null, commits = [];
  let rooms = [];

  // offsetTop statt getBoundingClientRect: Das ignoriert Verschiebungen durch laufende Einblendungen.
  const place = (el) => {
    let x = 0, y = 0;
    for (let e = el; e && e !== main; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return { left: x, top: y, right: x + el.offsetWidth, bottom: y + el.offsetHeight };
  };

  function measure() {
    C = parseFloat(getComputedStyle(root).getPropertyValue("--cell")) || 22;
    W = main.clientWidth;
    const edge = Math.round(place(main.querySelector(".section > .container")).left);
    ox = (edge % C) - C;
    if (ox <= -C) ox = 0;
    root.style.setProperty("--ox", `${ox}px`);
    H = innerHeight + MARGIN * 2;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rooms = $$("main > section[id]").filter((el) => PROGRAMS[el.id]).map((el) => {
      const old = rooms.find((r) => r.el === el);
      const box = place(el), r0 = Math.ceil(box.top / C), rows = Math.floor(box.bottom / C) - r0, cols = Math.ceil((W - ox) / C);
      const solid = new Uint8Array(cols * rows);
      const cellsOf = (b, pad = 0) => ({
        left: Math.max(0, Math.ceil((b.left - ox - pad) / C - 0.5)), right: Math.min(cols, Math.ceil((b.right - ox + pad) / C - 0.5)),
        top: Math.max(0, Math.ceil((b.top - pad) / C - 0.5) - r0), bottom: Math.min(rows, Math.ceil((b.bottom + pad) / C - 0.5) - r0),
      });
      for (const s of $$(SOLID, el)) {
        if (!s.offsetWidth) continue;
        const b = cellsOf(place(s), C > 18 && !s.matches(BOX) ? 14 : 5); // Text bekommt eine Zelle Luft, Karten nicht
        for (let y = b.top; y < b.bottom; y++) solid.fill(1, y * cols + b.left, y * cols + b.right);
      }
      if (old && old.cols === cols && old.r0 === r0 && old.solid.length === solid.length && old.solid.every((v, i) => v === solid[i])) return old;
      const { make, targets } = PROGRAMS[el.id];
      const room = {
        el, r0, cols, rows, solid, line: el.querySelector("[data-program] span"),
        view: () => [Math.floor(scrollY / C) - r0, Math.ceil((scrollY + innerHeight) / C) - r0],
        pointer: () => {
          if (!mouse) return null;
          const x = (mouse.x - ox) / C, y = (mouse.y + scrollY) / C - r0;
          return y >= 0 && y < rows ? { x, y } : null;
        },
        active: () => hovered,
        commits: () => commits,
      };
      if (targets) room.targets = $$(targets, el).filter((t) => t.offsetWidth).map((t) => {
        t.classList.remove("is-target");
        const b = cellsOf(place(t), 5), border = [];
        for (let y = b.top - 1; y <= b.bottom; y++) for (let x = b.left - 1; x <= b.right; x++) {
          if (x >= 0 && y >= 0 && x < cols && y < rows && !solid[y * cols + x]) border.push(y * cols + x);
        }
        const mid = (b.top + b.bottom) >> 1, side = b.left > cols / 2 ? b.right : b.left - 1;
        const far = (i) => Math.abs((i % cols) - side) + Math.abs(Math.floor(i / cols) - mid);
        return { ...b, el: t, border, name: t.querySelector("h3, h4")?.textContent.trim(), halt: border.reduce((a, i) => (far(i) < far(a) ? i : a), border[0]) };
      }).filter((t) => t.border.length);
      room.program = make(room);
      if (reducedMotion()) for (let k = 0; k < 500; k++) room.program.update(0.033);
      return room;
    });
    move(true);
  }

  function colors() {
    const style = getComputedStyle(canvas);
    accent = style.color; ink = style.borderTopColor; ground = style.outlineColor;
  }

  // Die Fläche scrollt mit der Seite mit und springt erst nach, wenn der Rand näher kommt. So zittert nichts.
  function move(force) {
    const want = Math.max(0, Math.min(main.offsetHeight - H, Math.round(scrollY) - MARGIN));
    if (!force && Math.abs(want - top) < MARGIN * 0.7) return;
    top = want;
    canvas.style.transform = `translateY(${top}px)`;
    draw();
  }

  const penFor = ({ cols, rows, r0 }) => {
    const from = Math.max(0, Math.floor(top / C) - r0), to = Math.min(rows, Math.ceil((top + H) / C) - r0);
    const gap = C > 18 ? 2 : 1.5, size = C - gap * 2;
    const X = (x) => ox + x * C, Y = (y) => (r0 + y) * C - top;
    const pen = {
      cell(i, a) {
        const y = Math.floor(i / cols);
        if (a < 0.012 || y < from || y >= to) return;
        ctx.globalAlpha = Math.min(1, a);
        ctx.fillRect(X(i % cols) + gap, Y(y) + gap, size, size);
      },
      each(fn) { for (let i = from * cols; i < to * cols; i++) fn(i); },
      // Glut plus ein fester Wert je nach Karte: map[i] ? on : off
      cells(heat, glow, map = null, on = 0, off = 0) { pen.each((i) => pen.cell(i, heat[i] * glow + (map ? (map[i] ? on : off) : 0))); },
      dot(x, y, s) { ctx.globalAlpha = 1; ctx.fillRect(X(x - s / 2), Y(y - s / 2), s * C, s * C); },
      rail(track) {
        ctx.beginPath();
        let prev = -9;
        for (const i of [...track, track[0]]) {
          const x = X((i % cols) + 0.5), y = Y(Math.floor(i / cols) + 0.5);
          if (Math.abs(i - prev) === 1 || Math.abs(i - prev) === cols) ctx.lineTo(x, y); else ctx.moveTo(x, y);
          prev = i;
        }
        ctx.lineJoin = "round";
        ctx.globalAlpha = 0.5; ctx.strokeStyle = accent; ctx.lineWidth = 8; ctx.stroke();
        ctx.globalAlpha = 1; ctx.strokeStyle = ground; ctx.lineWidth = 5; ctx.stroke();
      },
      ring(x, y) { ctx.globalAlpha = 1; ctx.fillStyle = ground; ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.rect(X(x) - 6, Y(y) - 6, 12, 12); ctx.fill(); ctx.stroke(); ctx.fillStyle = accent; },
      wagon([x, y], [nx, ny], first) {
        ctx.save();
        ctx.translate(X(x), Y(y)); ctx.rotate(Math.atan2(ny - y, nx - x));
        ctx.globalAlpha = 1; ctx.fillStyle = first ? ink : accent;
        ctx.fillRect(-C * 0.58, -C * 0.31, C * 1.16, C * 0.62);
        ctx.restore();
      },
    };
    return pen;
  };

  function draw() {
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    if (mouse) { // die Punkte des Rasters um den Zeiger werden heller
      const cx = Math.round((mouse.x - ox) / C), cy = Math.round((mouse.y + scrollY) / C);
      ctx.fillStyle = ink;
      for (let y = cy - 7; y <= cy + 7; y++) for (let x = cx - 7; x <= cx + 7; x++) {
        const d = Math.hypot(ox + x * C - mouse.x, y * C - scrollY - mouse.y) / (C * 7);
        if (d < 1) { ctx.globalAlpha = (1 - d) * 0.6; ctx.fillRect(ox + x * C - 1, y * C - top - 1, 2, 2); }
      }
    }
    for (const room of rooms) {
      if ((room.r0 + room.rows) * C < top || room.r0 * C > top + H) continue;
      ctx.fillStyle = accent;
      room.program.draw(penFor(room));
    }
    ctx.globalAlpha = 1;
  }

  const inView = (room) => (room.r0 + room.rows) * C > scrollY && room.r0 * C < scrollY + innerHeight;
  const say = () => { for (const r of rooms) if (r.line && inView(r)) r.line.textContent = r.program.say(); };

  function frame(now) {
    raf = 0;
    const seen = rooms.filter(inView);
    if (!seen.length || document.hidden || reducedMotion()) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const room of seen) room.program.update(dt);
    draw();
    if ((sayTimer += dt) > 0.4) { sayTimer = 0; say(); }
    raf = requestAnimationFrame(frame);
  }
  const wake = () => {
    if (raf || document.hidden || reducedMotion()) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  addEventListener("scroll", () => { move(false); wake(); if (reducedMotion()) say(); }, { passive: true });
  document.addEventListener("visibilitychange", wake);
  addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    mouse = { x: event.clientX, y: event.clientY };
    hovered = event.target.closest?.(".card") ?? null;
    if (!raf) draw();
  }, { passive: true });
  root.addEventListener("pointerleave", () => { mouse = null; hovered = null; if (!raf) draw(); });
  document.addEventListener("focusin", (event) => { hovered = event.target.closest?.(".card") ?? null; });
  document.addEventListener("click", (event) => {
    const room = rooms.find((r) => r.program.hit && r.el.contains(event.target));
    if (room && !reducedMotion()) room.program.hit((event.clientX - ox) / C, (event.clientY + scrollY) / C - room.r0);
  });

  const repaint = () => { colors(); draw(); };
  on("pf:theme", repaint);
  on("pf:accent", repaint);
  on("pf:motion", () => { measure(); wake(); });
  on("pf:github", (stats) => {
    const days = Object.keys(stats?.days ?? {}).map((d) => Date.parse(d) / 864e5 + 3).sort((a, b) => a - b); // +3: Woche beginnt am Montag
    const first = Math.floor(days[0] / 7);
    commits = days.map((d) => [Math.floor(d / 7) - first, d % 7]).filter(([w]) => w < 12);
  });

  colors();
  let timer = 0;
  const watch = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(() => { measure(); say(); wake(); }, 120); });
  [main, ...$$("main > section > .container > *, #projects-grid, #activity")].forEach((el) => watch.observe(el));
  document.fonts.ready.then(() => { measure(); say(); wake(); });
}
