import { LANES, lengthAt, ribbon } from "./lanes.js";
import { drawWords, reducedMotion, svgEl } from "./strands.js";

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const main = $("inhalt");

/* Design */
const themeButton = $("theme");
const paintTheme = () => {
  themeButton.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--ground").trim();
};
themeButton.addEventListener("click", () => {
  const swap = () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch { /* gilt dann nur für diesen Besuch */ }
    paintTheme();
  };
  if (!document.startViewTransition || reducedMotion()) swap();
  else document.startViewTransition(swap);
});
paintTheme();

/* Navigation */
const menuButton = $("menu-button");
const setMenu = (open) => {
  menuButton.setAttribute("aria-expanded", String(open));
  $("menu").classList.toggle("open", open);
};
menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
$("menu").addEventListener("click", () => setMenu(false));
addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || menuButton.getAttribute("aria-expanded") !== "true") return;
  setMenu(false);
  menuButton.focus();
});

/* Stränge: beginnen im Namen, laufen links durch die Seite und legen sich um ihr Projekt */
const graph = $("graph");
let strands = [];
let nodes = [];
let frontier = 0;
let ticking = false;
let start;
let drawnWidth;

const boxOf = (el, origin) => {
  const r = el.getBoundingClientRect();
  return { left: r.left - origin.left, right: r.right - origin.left, top: r.top - origin.top, bottom: r.bottom - origin.top };
};

function build() {
  // Nur bei neuer Breite neu setzen, sonst begänne die Zeichnung des Namens von vorn.
  if (drawnWidth !== main.clientWidth) {
    if (drawnWidth) $("name-lines").classList.add("still");
    drawnWidth = main.clientWidth;
    start = drawWords($("name-lines"), ["LUKAS", "ALISCHER"]);
  }
  const pitch = Math.max(start.unit, 4);
  root.style.setProperty("--pitch", `${pitch}px`);
  const thick = Math.max(Math.round(start.unit * 0.52), 2);
  root.style.setProperty("--strand", `${thick}px`);
  const fan = Math.min(Math.max(pitch * 3, 11), 28);
  root.style.setProperty("--fan", `${fan}px`);

  const origin = main.getBoundingClientRect();
  const name = boxOf($("name-lines"), origin);
  // Kanten auf ganzen Bildschirmpixeln bleiben scharf.
  const snap = (x) => Math.round(x + origin.left - thick / 2) + thick / 2 - origin.left;
  const column = (i) => snap(name.left + start.x + (i - 2) * pitch);
  const radius = Math.max(pitch * 2.2, 14);
  const gap = Math.max(pitch * 1.1, 8);
  const around = (el, x) => {
    const box = boxOf(el, origin);
    const [top, right, bottom] = [box.top - gap, box.right + gap, box.bottom + gap];
    return [[x, top], [right, top], [right, bottom], [x, bottom]];
  };
  const nodeY = (el) => {
    const mark = boxOf(el.querySelector("[data-at]") ?? el, origin);
    return (mark.top + mark.bottom) / 2;
  };

  nodes = [];
  const place = (el, x) => {
    const y = nodeY(el);
    nodes.push({ y, el: svgEl("circle", { class: "node", "data-lane": el.dataset.node, cx: x, cy: y, r: Math.max(pitch * 0.72, 5) }) });
    return y;
  };

  const fanTop = boxOf(document.querySelector(".log"), origin).top - fan * 3;
  const paths = LANES.map((lane, i) => {
    const x = column(i);
    const points = [[pitch === start.unit ? x : name.left + start.x + (i - 2) * start.unit, name.top + start.y - 1]];
    if (pitch !== start.unit) points.push([points[0][0], points[0][1] + 10], [x, points[0][1] + 26]);
    for (const frame of main.querySelectorAll(`[data-frame="${lane}"]`)) points.push(...around(frame, x));
    for (const el of main.querySelectorAll(`.commits [data-node="${lane}"]`)) place(el, x);
    // Im Werdegang fächert sich das Bündel zum Git-Graphen auf.
    const wide = snap(column(0) + i * fan);
    if (i > 0) {
      // tan(22,5°) hält die Linien auch in der Schräge parallel.
      const top = fanTop - i * pitch * 0.414;
      points.push([x, top], [wide, top + wide - x]);
    }
    const first = [...main.querySelectorAll(`.log [data-node="${lane}"]`)].map((el) => place(el, wide)).at(-1);
    // Ein Strang endet bei seinem ersten Eintrag und zweigt dort vom Studium ab.
    if (i > 0) points.push([wide, first + 40], [column(0), first + 40]);
    else points.push([x, first]);
    return { lane, points };
  });

  const x = column(0);
  const offer = $("offer");
  paths.push({ lane: "offen", points: [[x, place($("offer-start"), x)], ...around(offer, x)] });

  const height = main.scrollHeight;
  graph.setAttribute("viewBox", `0 0 ${origin.width} ${height}`);
  graph.style.height = `${height}px`;
  const known = new Map(strands.map((s) => [s.lane, s.shown > 0]));
  strands = paths.map(({ lane, points }) => {
    const d = ribbon(points, radius);
    const line = svgEl("path", { class: "strand", "data-lane": lane, d });
    const gapLine = svgEl("path", { class: "gap", d });
    return { lane, line, gapLine, first: points[0][1] };
  });
  // Weiter links liegende Stränge kreuzen über den anderen. Das Studium liegt ohne Lücke obenauf, damit Abzweige es berühren.
  const [trunk, ...others] = strands;
  graph.replaceChildren(...others.toReversed().flatMap((s) => [s.gapLine, s.line]), trunk.line, ...nodes.map((n) => n.el));
  for (const s of strands) {
    s.total = s.line.getTotalLength();
    const count = Math.ceil(s.total / 10);
    s.samples = Array.from({ length: count + 1 }, (_, i) => {
      const length = (s.total * i) / count;
      return { length, y: s.line.getPointAtLength(length).y };
    });
    s.shown = known.get(s.lane) ? lengthAt(s.samples, frontier) : 0;
    paint(s);
  }
  follow();
}

function paint(s) {
  for (const path of [s.gapLine, s.line]) path.style.strokeDasharray = `${s.shown} ${s.total + 10}`;
}

function follow() {
  const bottom = scrollY + innerHeight >= root.scrollHeight - 4;
  const seen = bottom || reducedMotion() ? Infinity : Math.max(scrollY + innerHeight * 0.8, innerHeight) - main.offsetTop;
  frontier = Math.max(frontier, seen);
  for (const s of strands) s.target = lengthAt(s.samples, frontier);
  for (const n of nodes) n.el.classList.toggle("on", n.y <= frontier);
  if (reducedMotion()) {
    for (const s of strands) { s.shown = s.target; paint(s); }
  } else if (!ticking) {
    ticking = true;
    requestAnimationFrame(tick);
  }
}

function tick() {
  let moving = false;
  for (const s of strands) {
    const rest = s.target - s.shown;
    if (rest <= 0) continue;
    s.shown = rest < 1 ? s.target : s.shown + rest * 0.09;
    paint(s);
    moving ||= s.shown < s.target;
  }
  ticking = moving;
  if (moving) requestAnimationFrame(tick);
}

/* Commits aus dem Schnappschuss der GitHub Action */
fetch("data/github.json").then((r) => r.json()).then(({ recent }) => {
  const commits = recent.filter((c) => c.repo.startsWith("ViewLive") && new URL(c.url).hostname === "github.com").slice(0, 4);
  if (!commits.length) return;
  $("commit-list").append(...commits.map(({ message, date, url }) => {
    const li = document.createElement("li");
    li.dataset.node = "viewlive";
    const hash = Object.assign(document.createElement("code"), { textContent: url.split("/").at(-1).slice(0, 7) });
    hash.dataset.at = "";
    const link = Object.assign(document.createElement("a"), { href: url, textContent: message, lang: "en" });
    const day = Object.assign(document.createElement("time"), {
      dateTime: date, textContent: new Date(date).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }),
    });
    li.append(hash, link, day);
    return li;
  }));
  $("commits").hidden = false;
}).catch(() => { /* ohne Schnappschuss bleibt die Liste ausgeblendet */ });

build();
setTimeout(() => $("name-lines").classList.add("still"), 3000);
let waiting;
new ResizeObserver(() => {
  cancelAnimationFrame(waiting);
  waiting = requestAnimationFrame(build);
}).observe(main);
addEventListener("scroll", follow, { passive: true });

/* Kenntnisse: Streifen zeigen, in welchem Projekt ein Werkzeug steckt */
for (const li of document.querySelectorAll("[data-in]")) {
  const lanes = LANES.filter((lane) => li.dataset.in.split(" ").includes(lane));
  const stripes = Object.assign(document.createElement("span"), { className: "stripes", ariaHidden: "true" });
  stripes.append(...lanes.map((lane) => {
    const i = document.createElement("i");
    i.dataset.lane = lane;
    return i;
  }));
  li.prepend(stripes);
}

/* Einen Strang hervorheben: gilt für die ganze Seite */
const picks = [...document.querySelectorAll("[data-pick]")];
const pick = (lane) => {
  if (lane) root.dataset.strand = lane;
  else delete root.dataset.strand;
  for (const b of picks) b.setAttribute("aria-pressed", String(b.dataset.pick === lane));
};
for (const b of picks) {
  b.addEventListener("click", () => pick(root.dataset.strand === b.dataset.pick ? null : b.dataset.pick));
}

/* Demos: die echten Anwendungen, im iframe ohne Zugriff auf diese Seite */
const POPUPS = "allow-scripts allow-popups allow-popups-to-escape-sandbox";
const DEMOS = {
  viewlive: { title: "ViewLive", src: "demos/viewlive/index.html", sandbox: `${POPUPS} allow-downloads`, allow: "clipboard-write" },
  blackout: { title: "Blackout", src: "demos/blackout/index.html", sandbox: "allow-scripts" },
  kite: { title: "KITE", src: "demos/kite/index.html", sandbox: POPUPS },
};
for (const button of document.querySelectorAll("[data-demo]")) {
  button.addEventListener("click", () => {
    const { title, src, sandbox, allow } = DEMOS[button.dataset.demo];
    const frame = document.createElement("iframe");
    frame.title = title;
    frame.setAttribute("sandbox", sandbox);
    if (allow) frame.allow = allow;
    frame.src = button.dataset.demo === "viewlive" ? `${src}#theme=${root.dataset.theme}&autoplay=1` : src;
    frame.addEventListener("load", () => {
      frame.focus({ preventScroll: true });
      frame.contentWindow.postMessage({ type: "portfolio-demo-visible" }, "*");
    });
    const stage = button.closest(".stage");
    stage.classList.add("running");
    stage.replaceChildren(frame);
  });
}

/* Kontakt */
$("copy").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText("lukas.alischer04@gmail.com");
    button.textContent = "Adresse kopiert";
  } catch {
    button.textContent = "Kopieren nicht möglich";
  }
  setTimeout(() => { button.textContent = "Adresse kopieren"; }, 2000);
});
$("print").addEventListener("click", () => print());
