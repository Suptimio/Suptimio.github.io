import { LISTS, record, SORTS } from "../lib/sorts.js";

const COUNT = 32;
const hex = (color) => color.trim().match(/[0-9a-f]{2}/gi).map((x) => parseInt(x, 16));
const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));

// Vier Verfahren, dieselbe Liste. Jede Linie ist eine Zahl, nach rechts laufen die Vergleiche. Gescrollt wird durch die Zeit.
export default function sorts(area) {
  const plots = [...area.querySelectorAll("[data-sort]")].map((el) => ({
    el, sort: SORTS[el.dataset.sort], canvas: el.querySelector("canvas"), count: el.querySelector("output"),
  }));
  const choices = [...area.querySelectorAll("[data-list]")];
  let most = 0;
  let picked = -1;

  function fill(kind) {
    const list = LISTS[kind](COUNT);
    for (const plot of plots) plot.states = record(plot.sort, list);
    most = Math.max(...plots.map((p) => p.states.length - 1));
    for (const b of choices) b.setAttribute("aria-pressed", String(b.dataset.list === kind));
    draw();
    reveal();
  }

  function draw() {
    const style = getComputedStyle(area);
    const [ground, accent, ink] = ["--ground", "--accent", "--ink"].map((v) => hex(style.getPropertyValue(v)));
    const pale = mix(ground, accent, 0.3);
    const scale = Math.min(2, devicePixelRatio);
    for (const { canvas, states } of plots) {
      const { clientWidth: width, clientHeight: height } = canvas;
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");
      ctx.scale(scale, scale);
      ctx.lineJoin = "round";
      const row = height / COUNT;
      const at = states.map((state) => {
        const where = [];
        state.forEach((value, i) => { where[value] = i; });
        return where;
      });
      for (let value = 0; value < COUNT; value += 1) {
        const t = value / (COUNT - 1);
        ctx.strokeStyle = `rgb(${t < 0.5 ? mix(pale, accent, t * 2) : mix(accent, ink, t * 2 - 1)})`;
        ctx.globalAlpha = picked < 0 || picked === value ? 1 : 0.16;
        ctx.lineWidth = Math.max(1, row * (picked === value ? 0.95 : 0.6));
        ctx.beginPath();
        at.forEach((where, k) => ctx.lineTo((k / most) * width, (where[value] + 0.5) * row));
        ctx.stroke();
      }
    }
  }

  function reveal() {
    const box = area.getBoundingClientRect();
    const way = box.height - innerHeight;
    const progress = Math.min(1, Math.max(0, (parseFloat(getComputedStyle(area).scrollPaddingTop) - box.top) / way * 1.12 + 0.02));
    const now = Math.round(progress * most);
    for (const { canvas, count, el, states } of plots) {
      const total = states.length - 1;
      canvas.style.clipPath = `inset(0 ${100 - progress * 100}% 0 0)`;
      count.textContent = now < total ? `${now} Vergleiche` : `fertig nach ${total}`;
      el.classList.toggle("done", now >= total);
    }
  }

  // Zeigt der Cursor auf eine Linie, leuchtet dieselbe Zahl in allen vier Bildern.
  area.addEventListener("pointermove", ({ target, offsetX, offsetY }) => {
    const plot = plots.find((p) => p.canvas === target);
    const state = plot?.states[Math.round((offsetX / plot.canvas.clientWidth) * most)] ?? plot?.states.at(-1);
    const value = state ? state[Math.min(COUNT - 1, Math.max(0, Math.floor((offsetY / plot.canvas.clientHeight) * COUNT)))] : -1;
    if (value === picked) return;
    picked = value;
    draw();
  });
  area.addEventListener("pointerleave", () => {
    picked = -1;
    draw();
  });
  for (const b of choices) b.addEventListener("click", () => fill(b.dataset.list));
  addEventListener("scroll", reveal, { passive: true });
  addEventListener("themechange", draw);
  new ResizeObserver(() => { draw(); reveal(); }).observe(plots[0].canvas);
  fill("zufall");
}
