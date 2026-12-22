import { still } from "../lib/motion.js";
import { day, end, start } from "../lib/time.js";
import { createWisch } from "../lib/wisch.js";

const NAMES = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const LONG = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const HINT = matchMedia("(hover: hover)").matches
  ? "Fahr über die Zeitachse, zieh sie zur Seite oder zoome hinein."
  : "Zieh die Zeitachse zur Seite oder zoome mit zwei Fingern.";
const TODAY = day(Date.now());
const LIMIT = { from: 2015, to: TODAY + 0.6 };

// Zeitachse zum Ziehen und Zoomen. Gezeigt wird immer der Ausschnitt view.from bis view.to (in Jahren).
export default function timeline(area) {
  const viewport = area.querySelector(".viewport");
  const lanes = area.querySelector(".lanes");
  const canvas = area.querySelector("canvas");
  const playhead = area.querySelector(".playhead");
  const readout = area.querySelector(".readout");
  const buttons = [...area.querySelectorAll("[data-range]")];
  const wisch = createWisch("wisch-zeit", [lanes], 0.35);

  const spans = [...area.querySelectorAll(".span")].map((el) => {
    el.style.setProperty("--row", el.dataset.row);
    return {
      el, label: el.firstElementChild, title: el.querySelector("b").textContent,
      from: start(el.dataset.from), to: el.dataset.to ? end(el.dataset.to) : TODAY,
    };
  });
  for (const span of spans) {
    const row = spans.filter((s) => s.el.parentElement === span.el.parentElement && s.el.dataset.row === span.el.dataset.row);
    span.previous = row[row.indexOf(span) - 1];
    span.next = row[row.indexOf(span) + 1];
  }
  const days = [...area.querySelectorAll(".day")].map((el) => {
    el.style.setProperty("--count", Math.min(4, el.dataset.count));
    return { el, at: day(el.dataset.day), count: Number(el.dataset.count) };
  });
  for (const lane of lanes.children) lane.style.setProperty("--rows", lane.dataset.rows);

  // Links stehen die Namen der Spuren, die Zeit beginnt rechts daneben.
  let width = viewport.clientWidth;
  let gutter = 0;
  let inner = width;
  const narrow = width < 700;
  const RANGES = {
    alles: { from: 2015.2, to: TODAY + 0.25 },
    studium: { from: narrow ? 2024.2 : 2023.2, to: TODAY + 0.12 },
    jahr: { from: 2025.98, to: TODAY + 0.03 },
    wochen: { from: TODAY - 0.17, to: TODAY + 0.012 },
  };
  const view = { ...(still.matches ? RANGES.studium : RANGES.alles) };
  let target = { ...view };
  let pace = 9;
  let frame = 0;
  let time = 0;
  let pointer = null;

  const x = (t) => gutter + ((t - view.from) / (view.to - view.from)) * inner;
  const at = (px) => view.from + ((px - gutter) / inner) * (view.to - view.from);

  function clamp({ from, to }) {
    const size = Math.min(LIMIT.to - LIMIT.from, Math.max(1 / 18, to - from));
    const middle = (from + to) / 2;
    const left = Math.min(LIMIT.to - size, Math.max(LIMIT.from, middle - size / 2));
    return { from: left, to: left + size };
  }

  function drawGrid() {
    const scale = Math.min(2, devicePixelRatio);
    const height = viewport.clientHeight;
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
    }
    const ctx = canvas.getContext("2d");
    const style = getComputedStyle(area);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const month = inner / (view.to - view.from) / 12;
    const step = month > 14 ? 1 : month > 5 ? 3 : 12;
    ctx.font = `500 14px ${style.fontFamily}`;
    ctx.textBaseline = "middle";
    for (let m = Math.floor(view.from * 12 / step) * step; m <= view.to * 12; m += step) {
      const px = Math.round(x(m / 12)) + 0.5;
      if (px < gutter) continue;
      const january = m % 12 === 0;
      ctx.fillStyle = style.getPropertyValue(january ? "--rule" : "--line");
      ctx.fillRect(px - 0.5, january ? 0 : 32, 1, height);
      if (january) {
        ctx.fillStyle = style.color;
        ctx.fillText(m / 12, px + 8, 16);
      } else if (month * step > 40) {
        ctx.fillStyle = style.getPropertyValue("--soft");
        ctx.fillText(NAMES[m % 12], px + 8, 16);
      }
    }
    // Liegt kein Januar im Bild, steht das Jahr trotzdem links.
    if (Math.ceil(view.from) > view.to) {
      ctx.fillStyle = style.color;
      ctx.fillText(Math.floor(view.from), gutter + 8, 16);
    }
  }

  function place() {
    for (const span of spans) {
      const [left, right] = [x(span.from), x(span.to)];
      const size = Math.max(6, right - left);
      span.el.style.transform = `translateX(${left}px)`;
      span.el.style.width = `${size}px`;
      const hidden = Math.max(0, gutter - left);
      const seen = Math.min(right, width) - Math.max(left, gutter);
      const free = Math.min(width, span.next ? x(span.next.from) : width) - right - 16;
      const before = left - (span.previous ? x(span.previous.to) : gutter) - 16;
      // Beschriftung: am liebsten im Balken, sonst rechts daneben, sonst links. Wird es eng, nur der Titel, ganz ohne Platz gar nichts.
      const [full, short] = [span.text, span.short];
      const inside = seen >= short + 12;
      const place = inside ? seen >= full + 24 : free >= full || (free < short && before >= full);
      const text = place ? full : short;
      const offset = inside ? hidden + Math.min(12, (seen - text) / 2) : free >= short ? size + 8 : -text - 8;
      span.el.classList.toggle("out", !inside);
      span.el.classList.toggle("short", !place);
      span.el.classList.toggle("bare", !inside && free < short && before < short);
      span.el.classList.toggle("away", right < gutter || left > width);
      span.label.style.transform = `translateX(${offset}px)`;
    }
    const size = Math.max(3, inner / (view.to - view.from) / 365 - 2);
    for (const { el, at: t } of days) {
      el.classList.toggle("away", x(t) < gutter);
      el.style.transform = `translateX(${x(t)}px)`;
      el.style.width = `${size}px`;
    }
    point();
  }

  // Der Zeiger liest ab, was zu diesem Zeitpunkt lief.
  function point() {
    viewport.classList.toggle("reading", pointer !== null);
    if (pointer === null) {
      readout.textContent = HINT;
      return;
    }
    const t = at(Math.max(gutter, pointer));
    const month = Math.floor((t % 1) * 12);
    playhead.style.transform = `translateX(${Math.max(gutter, pointer)}px)`;
    playhead.classList.toggle("left", pointer > width - 140);
    playhead.firstElementChild.textContent = `${NAMES[month]} ${Math.floor(t)}`;
    const running = spans.filter((span) => {
      const on = t >= span.from && t <= span.to;
      span.el.classList.toggle("running", on);
      return on;
    });
    const list = running.map((span) => span.title).join(", ");
    const commits = days.find((d) => Math.abs(d.at + 0.5 / 365 - t) < 0.5 / 365);
    readout.replaceChildren(
      Object.assign(document.createElement("b"), { textContent: `${LONG[month]} ${Math.floor(t)}` }),
      ` ${t > TODAY ? "liegt noch vor mir" : list || "nichts eingetragen"}${commits ? `, ${commits.count} ${commits.count === 1 ? "Commit" : "Commits"}` : ""}`,
    );
  }

  function mark() {
    for (const b of buttons) {
      const range = clamp(RANGES[b.dataset.range]);
      b.setAttribute("aria-pressed", String(Math.abs(range.from - target.from) < 0.01 && Math.abs(range.to - target.to) < 0.01));
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - time) / 1000);
    time = now;
    const before = x(TODAY);
    const zoom = view.to - view.from;
    const k = 1 - Math.exp(-dt * pace);
    view.from += (target.from - view.from) * k;
    view.to += (target.to - view.to) * k;
    const size = view.to - view.from;
    const near = (Math.abs(target.from - view.from) + Math.abs(target.to - view.to)) / size < 0.0004;
    if (near) Object.assign(view, target);
    // Verwischt wird beim Schieben, nicht beim Zoomen.
    const smeared = wisch(Math.abs(size / zoom - 1) < 0.002 ? x(TODAY) - before : 0);
    drawGrid();
    place();
    if (near && !smeared) {
      frame = 0;
      pace = 9;
    } else frame = requestAnimationFrame(loop);
  }
  function go(range, speed) {
    target = clamp(range);
    if (speed) pace = speed;
    mark();
    if (still.matches) Object.assign(view, target);
    if (!frame) {
      time = performance.now();
      frame = requestAnimationFrame(loop);
    }
  }
  const zoom = (factor, px = gutter + inner / 2) => {
    const center = target.from + ((px - gutter) / inner) * (target.to - target.from);
    go({ from: center - (center - target.from) * factor, to: center + (target.to - center) * factor });
  };
  const shift = (px) => {
    const t = (px / inner) * (target.to - target.from);
    go({ from: target.from + t, to: target.to + t });
  };

  /* Bedienung */
  area.querySelector(".tools").addEventListener("click", ({ target: el }) => {
    const button = el.closest("button");
    if (button?.dataset.range) go(RANGES[button.dataset.range], 5);
    if (button?.dataset.zoom) zoom(Number(button.dataset.zoom));
  });
  viewport.addEventListener("wheel", (event) => {
    const sideways = event.shiftKey ? event.deltaY || event.deltaX : event.deltaX;
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      zoom(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * 0.008), event.clientX - viewport.getBoundingClientRect().left);
    } else if (Math.abs(sideways) > Math.abs(event.shiftKey ? 0 : event.deltaY)) {
      event.preventDefault();
      shift(sideways);
    }
  }, { passive: false });
  viewport.addEventListener("keydown", (event) => {
    const act = {
      ArrowLeft: () => shift(-width / 6), ArrowRight: () => shift(width / 6),
      "+": () => zoom(0.7), "-": () => zoom(1.4), Home: () => go(RANGES.alles, 5), End: () => go(RANGES.wochen, 5),
    }[event.key];
    if (!act || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    act();
  });

  const fingers = new Map();
  let moved = 0;
  let velocity = 0;
  let stamp = 0;
  const local = (event) => event.clientX - viewport.getBoundingClientRect().left;
  viewport.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    fingers.set(event.pointerId, local(event));
    if (fingers.size === 1) moved = 0;
    velocity = 0;
  });
  addEventListener("pointermove", (event) => {
    const px = local(event);
    if (fingers.has(event.pointerId)) {
      const others = [...fingers].filter(([id]) => id !== event.pointerId).map(([, value]) => value);
      const old = fingers.get(event.pointerId);
      fingers.set(event.pointerId, px);
      pace = 40;
      if (others.length) {
        zoom(Math.max(20, Math.abs(old - others[0])) / Math.max(20, Math.abs(px - others[0])), (px + others[0]) / 2);
        moved = 99;
      } else {
        moved += Math.abs(px - old);
        if (moved > 4) {
          viewport.classList.add("dragging");
          velocity = velocity * 0.6 + ((old - px) / Math.max(1, event.timeStamp - stamp)) * 0.4;
          shift(old - px);
        }
      }
      stamp = event.timeStamp;
    }
    if (event.pointerType !== "mouse" && !fingers.size) return;
    const inside = viewport.contains(event.target);
    if (!inside && !fingers.size && pointer === null) return;
    pointer = inside || fingers.size ? px : null;
    if (!frame) point();
  });
  const release = (event) => {
    if (!fingers.delete(event.pointerId)) return;
    if (!fingers.size) viewport.classList.remove("dragging");
    if (event.pointerType !== "mouse") {
      pointer = null;
      if (!frame) point();
    }
    if (moved > 4 && !fingers.size && event.timeStamp - stamp < 80 && Math.abs(velocity) > 0.1) {
      pace = 4;
      shift(velocity * 260);
    }
  };
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  viewport.addEventListener("dragstart", (event) => event.preventDefault());

  // Klick auf eine Station zoomt hinein, ein Projekt führt nach unten zu seinem Bereich.
  viewport.addEventListener("click", (event) => {
    const el = event.target.closest(".span");
    // detail ist 0, wenn der Klick von der Tastatur oder aus der Suche kommt.
    if (event.detail && moved > 4) event.preventDefault();
    else if (el?.closest("[data-lane=projekte]")) {
      // Der ganze Balken ist klickbar, und das Projekt soll links bündig stehen.
      event.preventDefault();
      document.getElementById(el.dataset.id).scrollIntoView({ block: "start", inline: "start" });
    } else if (el) {
      event.preventDefault();
      const span = spans.find((s) => s.el === el);
      const pad = (span.to - span.from) * 0.35;
      go({ from: span.from - pad, to: span.to + pad }, 5);
    }
  });
  // Mit der Tabulatortaste angesteuerte Einträge ins Bild holen.
  viewport.addEventListener("focusin", (event) => {
    const span = spans.find((s) => s.el.contains(event.target));
    if (!span || !event.target.matches(":focus-visible")) return;
    if (span.to < target.from || span.from > target.to) {
      const half = (target.to - target.from) / 2;
      const middle = (span.from + span.to) / 2;
      go({ from: middle - half, to: middle + half });
    }
  });

  const measure = () => {
    width = viewport.clientWidth;
    gutter = parseFloat(getComputedStyle(viewport).scrollPaddingLeft);
    inner = width - gutter;
    for (const span of spans) {
      span.el.classList.remove("short");
      span.text = span.label.offsetWidth;
      span.short = span.label.firstElementChild.offsetWidth;
    }
    drawGrid();
    place();
  };
  new ResizeObserver(measure).observe(viewport);
  addEventListener("themechange", drawGrid);
  document.fonts.ready.then(measure);
  area.querySelector(".tools").hidden = false;
  area.classList.add("live");
  measure();
  mark();
  // Erst das ganze Leben, dann hinein ins Studium.
  if (!still.matches) setTimeout(() => { if (!frame && !fingers.size) go(RANGES.studium, 2.6); }, 500);
}
