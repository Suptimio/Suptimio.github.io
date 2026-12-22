import { still } from "../lib/motion.js";
import { crossings, places, untangle } from "../lib/untangle.js";

const PAUSE = 1100; // Millisekunden zwischen zwei Schritten
const SVG = "http://www.w3.org/2000/svg";

// Kenntnisse links, Projekte rechts, dazwischen Kabel. Der Cursor zupft an ihnen wie an Saiten.
export default function cables(area) {
  const loom = area.querySelector(".loom");
  const svg = loom.querySelector("svg");
  const note = area.querySelector(".cables-note");
  const total = area.querySelector(".count b");
  const [mess, step, solve] = area.querySelectorAll(".set button");
  const sides = [...loom.querySelectorAll("ul")].map((ul) => [...ul.querySelectorAll("button, a")].map((el) => ({ el, y: 0, goal: 0, wait: 0 })));
  const [skills, projects] = sides;
  const links = skills.flatMap(({ el }, i) => el.dataset.in.split(" ").map((id) => [i, projects.findIndex((p) => p.el.dataset.id === id)]));
  const cords = links.map(([, b]) => {
    const path = svg.appendChild(document.createElementNS(SVG, "path"));
    path.dataset.tone = b;
    return { path, ends: [{ y: 0, goal: 0 }, { y: 0, goal: 0 }], pull: 0, speed: 0 };
  });

  let orders;
  let steps;
  let auto = false;
  let timer = 0;
  let frame = 0;
  let last = 0;
  let width = 0;
  let pitch = 0;
  let pinned = null;

  // Zielhöhen: links gleichmäßig verteilt, rechts so hoch wie das Bündel. Jedes Kabel hat an beiden Enden seinen eigenen Platz.
  function aim() {
    const at = orders.map(places);
    const gap = pitch * 0.28;
    const height = skills.length * pitch;
    const bundle = projects.map((_, p) => links.filter(([, b]) => b === p).length * gap);
    const air = (height - bundle.reduce((a, b) => a + b, 0)) / projects.length;
    let y = air / 2;
    for (const p of orders[1]) {
      projects[p].goal = y + bundle[p] / 2;
      y += bundle[p] + air;
    }
    skills.forEach((s, i) => { s.goal = (at[0][i] + 0.5) * pitch; });
    sides.forEach((side, s) => side.forEach((node, n) => {
      node.wait = at[s][n] * 14;
      const own = links.map((l, i) => [l, i]).filter(([l]) => l[s] === n).sort(([a], [b]) => at[1 - s][a[1 - s]] - at[1 - s][b[1 - s]]);
      own.forEach(([, i], k) => { cords[i].ends[s].goal = (k - (own.length - 1) / 2) * gap; });
    }));
    wake();
  }

  function tick(now) {
    const dt = Math.min(32, now - last);
    last = now;
    let busy = false;
    const move = (thing, speed) => {
      const rest = thing.goal - thing.y;
      thing.y = Math.abs(rest) < 0.1 || still.matches ? thing.goal : thing.y + rest * (1 - Math.exp(-dt / speed));
      busy ||= thing.y !== thing.goal;
    };
    for (const node of sides.flat()) {
      if (node.wait > 0 && !still.matches) { node.wait -= dt; busy = true; } else move(node, 150);
      node.el.parentElement.style.transform = `translateY(${node.y}px) translateY(-50%)`;
    }
    cords.forEach((cord, i) => {
      cord.ends.forEach((end) => move(end, 150));
      cord.speed += (-cord.pull * 0.0016 - cord.speed * 0.0045) * dt;
      cord.pull += cord.speed * dt;
      if (Math.abs(cord.pull) + Math.abs(cord.speed) * 30 < 0.1) cord.pull = cord.speed = 0;
      else busy = true;
      const [a, b] = links[i];
      cord.from = skills[a].y + cord.ends[0].y;
      cord.to = projects[b].y + cord.ends[1].y;
      cord.path.setAttribute("d", `M0 ${cord.from}C${width * 0.45} ${cord.from + cord.pull} ${width * 0.55} ${cord.to + cord.pull} ${width} ${cord.to}`);
    });
    total.textContent = crossings(links, skills.map((s) => s.y), projects.map((p) => p.y));
    frame = busy ? requestAnimationFrame(tick) : 0;
  }
  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function advance() {
    clearTimeout(timer);
    const { value, done } = steps.next();
    step.disabled = solve.disabled = done;
    if (done) {
      auto = false;
      note.textContent = "Fertig. Kein Tausch macht es mehr besser.";
      return;
    }
    orders = value;
    aim();
    if (auto) timer = setTimeout(advance, still.matches ? 0 : PAUSE);
  }
  function tangle() {
    clearTimeout(timer);
    auto = false;
    const mixed = (side) => side.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
    orders = sides.map(mixed);
    steps = untangle(links, ...orders);
    step.disabled = solve.disabled = false;
    note.textContent = "";
    aim();
  }
  const run = () => {
    auto = true;
    advance();
  };
  mess.addEventListener("click", tangle);
  step.addEventListener("click", () => { auto = false; advance(); });
  solve.addEventListener("click", run);

  // Eine Kenntnis oder ein Projekt zeigen: nur die eigenen Kabel leuchten.
  function show(node) {
    const side = skills.includes(node) ? 0 : 1;
    const own = links.map((l) => Boolean(node) && l[side] === sides[side].indexOf(node));
    loom.classList.toggle("picking", Boolean(node));
    cords.forEach(({ path }, i) => path.classList.toggle("on", own[i]));
    sides.forEach((nodes, s) => nodes.forEach((n, i) => n.el.classList.toggle("on", n === node || links.some((l, k) => own[k] && l[s] === i))));
  }
  for (const node of sides.flat()) {
    node.el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(node); });
    node.el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") show(pinned); });
    node.el.addEventListener("focus", () => { if (node.el.matches(":focus-visible")) show(node); });
    node.el.addEventListener("blur", () => show(pinned));
  }
  for (const node of skills) {
    node.el.addEventListener("click", () => {
      pinned = pinned === node ? null : node;
      for (const s of skills) s.el.setAttribute("aria-pressed", String(s === pinned));
      show(pinned);
      note.textContent = pinned ? `${node.el.textContent} steckt in: ${links.filter(([a]) => skills[a] === node).map(([, b]) => projects[b].el.textContent).join(", ")}.` : "";
    });
  }

  // Höhe eines Kabels an der Stelle x. Die Kurve steigt nur, also reicht Halbieren.
  function height({ from, to, pull }, x) {
    let [low, high] = [0, 1];
    for (let i = 0; i < 10; i += 1) {
      const t = (low + high) / 2;
      if (3 * t * (1 - t) ** 2 * 0.45 + 3 * t * t * (1 - t) * 0.55 + t ** 3 < x / width) low = t;
      else high = t;
    }
    const t = low;
    return from + (to - from) * (3 * t * t - 2 * t ** 3) + pull * 3 * t * (1 - t);
  }
  let before = null;
  svg.addEventListener("pointermove", ({ offsetX: x, offsetY: y }) => {
    if (before && !still.matches) {
      for (const cord of cords) {
        const [was, is] = [before.y - height(cord, before.x), y - height(cord, x)];
        if (was * is < 0) cord.speed += Math.max(-0.9, Math.min(0.9, (is - was) * 0.05));
      }
      wake();
    }
    before = { x, y };
  });
  svg.addEventListener("pointerleave", () => { before = null; });

  tangle();
  new ResizeObserver(() => {
    if (svg.clientWidth === width) return;
    width = svg.clientWidth;
    pitch = parseFloat(getComputedStyle(loom).getPropertyValue("--pitch"));
    loom.style.height = `${skills.length * pitch}px`;
    aim();
  }).observe(svg);
  // Entwirrt sich einmal von selbst, sobald man es sieht.
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    timer = setTimeout(run, 700);
  }, { threshold: 0.4 });
  seen.observe(loom);
}
