import { letters, next } from "../lib/life.js";
import { still } from "../lib/motion.js";

const HEAT = 34; // so viele Generationen bleibt eine Stelle nach der Berührung wach
const PACE = 90; // Millisekunden je Generation

// Der Name als Startmuster. Rund um den Zeiger gelten Conways Regeln, danach wächst der Name wieder nach.
export default function life(area) {
  const canvas = area.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const status = area.querySelector("[data-status]");
  const [play, step, reset] = area.querySelectorAll("button");
  let cols, rows, size, shift, name, cells, heat, fresh;
  let generation = 0;
  let running = false;
  let timer = 0;
  let visible = true;

  function setup() {
    const width = canvas.clientWidth;
    const edge = parseFloat(getComputedStyle(area).getPropertyValue("scroll-padding-left"));
    const lines = width < 700 ? ["LUKAS", "ALISCHER"] : ["LUKAS ALISCHER"];
    const drawn = lines.flatMap((line, i) => [...(i ? ["", "", ""] : []), ...letters(line)]);
    size = Math.min(22, Math.floor((width - edge * 2) / Math.max(...drawn.map((row) => row.length))));
    const pad = Math.floor(edge / size);
    shift = edge - pad * size;
    cols = Math.ceil((width - shift) / size) + 1;
    const above = width < 700 ? 5 : 6;
    rows = drawn.length + above * 2;
    name = new Uint8Array(cols * rows);
    drawn.forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") name[(y + above) * cols + x + pad + 1] = 1; }));
    shift -= size;
    canvas.style.height = `${rows * size}px`;
    const scale = Math.min(2, devicePixelRatio);
    canvas.width = width * scale;
    canvas.height = rows * size * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    restart();
  }
  function restart() {
    cells = name.slice();
    fresh = new Uint8Array(name.length);
    heat = new Uint8Array(name.length);
    generation = 0;
    draw();
  }

  function draw() {
    const style = getComputedStyle(area);
    const width = canvas.clientWidth;
    ctx.clearRect(0, 0, width, rows * size);
    ctx.fillStyle = style.getPropertyValue("--line");
    ctx.globalAlpha = 0.5;
    for (let x = 0; x <= cols; x += 1) ctx.fillRect(Math.round(shift + x * size), 0, 1, rows * size);
    for (let y = 1; y < rows; y += 1) ctx.fillRect(0, y * size, width, 1);
    ctx.globalAlpha = 1;
    for (const born of [0, 1]) {
      ctx.fillStyle = style.getPropertyValue(born ? "--accent" : "--ink");
      cells.forEach((on, i) => {
        if (on && fresh[i] === born) ctx.fillRect(Math.round(shift + (i % cols) * size) + 1, Math.floor(i / cols) * size + 1, size - 1, size - 1);
      });
    }
    status.textContent = `Generation ${generation}, ${cells.reduce((a, b) => a + b)} lebende Zellen`;
  }

  function advance(everywhere) {
    const before = cells;
    cells = before.map((on, i) => (everywhere || heat[i] ? next(before, cols, i) : name[i]));
    // Grün ist, was es im Namen nicht gibt.
    fresh = cells.map((on, i) => (on && !name[i] ? 1 : 0));
    heat = heat.map((h) => Math.max(0, h - 1));
    generation += 1;
    draw();
  }
  function tick() {
    timer = 0;
    if (!visible) return;
    if (running || heat.some(Boolean)) {
      advance(running);
      wake();
    } else if (cells.some((on, i) => on !== name[i])) restart();
    else generation = 0;
  }
  function wake() {
    if (!timer) timer = setTimeout(tick, PACE);
  }

  // Der Zeiger setzt Zellen und weckt die Umgebung.
  canvas.addEventListener("pointermove", (event) => {
    if (still.matches) return;
    const cx = Math.floor((event.offsetX - shift) / size);
    const cy = Math.floor(event.offsetY / size);
    for (let y = Math.max(0, cy - 4); y <= Math.min(rows - 1, cy + 4); y += 1) {
      for (let x = Math.max(0, cx - 4); x <= Math.min(cols - 1, cx + 4); x += 1) {
        const far = Math.hypot(x - cx, y - cy);
        const i = y * cols + x;
        if (far < 4.3) heat[i] = HEAT;
        if (far < 1.5 && Math.random() < 0.4) cells[i] = 1;
      }
    }
    wake();
  });

  const run = (on) => {
    running = on;
    play.textContent = on ? "Pause" : "Start";
    if (on) wake();
  };
  play.addEventListener("click", () => run(!running));
  step.addEventListener("click", () => { run(false); heat.fill(0); clearTimeout(timer); timer = 0; advance(true); });
  reset.addEventListener("click", () => { run(false); restart(); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  }).observe(canvas);
  addEventListener("themechange", draw);

  area.classList.add("live");
  let width = canvas.clientWidth;
  setup();
  new ResizeObserver(() => {
    if (canvas.clientWidth === width) return;
    width = canvas.clientWidth;
    setup();
  }).observe(area);
}
