import { $, $$, emit, h, reducedMotion, store } from "./util.js";

const root = document.documentElement;

export const SWATCHES = [
  { name: "Blau", value: "#3d8bff" },
  { name: "Cyan", value: "#22c3ee" },
  { name: "Türkis", value: "#14b8a6" },
  { name: "Grün", value: "#22c55e" },
  { name: "Gelb", value: "#eab308" },
  { name: "Orange", value: "#f97316" },
  { name: "Rot", value: "#ef4444" },
  { name: "Pink", value: "#ec4899" },
  { name: "Violett", value: "#8b5cf6" },
  { name: "Stahl", value: "#94a3b8" },
];

const NAMED = Object.fromEntries(SWATCHES.map((s) => [s.name.toLowerCase(), s.value]));
NAMED.blue = "#3d8bff"; NAMED.green = "#22c55e"; NAMED.red = "#ef4444"; NAMED.orange = "#f97316";
NAMED.pink = "#ec4899"; NAMED.yellow = "#eab308"; NAMED.purple = "#8b5cf6"; NAMED.lila = "#8b5cf6";

export const getTheme = () => (root.dataset.theme === "light" ? "light" : "dark");

export function setTheme(theme, origin) {
  const next = theme === "light" ? "light" : "dark";
  if (next === getTheme()) return;
  const apply = () => {
    root.dataset.theme = next;
    store.set("theme", next);
    updateThemeUi();
    emit("pf:theme", next);
  };
  if (!document.startViewTransition || reducedMotion()) return apply();
  const x = origin?.x ?? innerWidth - 80;
  const y = origin?.y ?? 40;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(apply);
  transition.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(.22,.8,.24,1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {});
}

export const toggleTheme = (origin) => setTheme(getTheme() === "dark" ? "light" : "dark", origin);

export function normalizeColor(input) {
  if (typeof input !== "string") return null;
  let value = input.trim().toLowerCase();
  if (NAMED[value]) return NAMED[value];
  if (!value.startsWith("#")) value = `#${value}`;
  if (/^#[0-9a-f]{3}$/.test(value)) value = `#${[...value.slice(1)].map((c) => c + c).join("")}`;
  return /^#[0-9a-f]{6}$/.test(value) ? value : null;
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getAccent() {
  const custom = store.get("accent");
  if (normalizeColor(custom)) return custom;
  return getComputedStyle(root).getPropertyValue("--accent").trim() || "#3d8bff";
}

export function setAccent(color) {
  const hex = normalizeColor(color);
  if (!hex) {
    root.style.removeProperty("--accent");
    root.style.removeProperty("--on-accent");
    store.remove("accent");
  } else {
    root.style.setProperty("--accent", hex);
    root.style.setProperty("--on-accent", luminance(hex) > 0.6 ? "#05070b" : "#ffffff");
    store.set("accent", hex);
  }
  updateColorUi();
  emit("pf:accent", getAccent());
  return hex;
}

export function randomAccent() {
  const hue = Math.floor(Math.random() * 360);
  const s = 0.85, l = 0.58;
  const f = (n) => {
    const k = (n + hue / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, "0");
  };
  return setAccent(`#${f(0)}${f(8)}${f(4)}`);
}

export function setMotion(mode) {
  if (mode === "reduced" || mode === "full") {
    root.dataset.motion = mode;
    store.set("motion", mode);
  }
  updateColorUi();
  emit("pf:motion", reducedMotion());
}

function updateThemeUi() {
  const button = $("#theme-toggle");
  if (button) button.setAttribute("aria-label", getTheme() === "dark" ? "Zum hellen Design wechseln" : "Zum dunklen Design wechseln");
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", getTheme() === "dark" ? "#05070b" : "#f6f8fc");
}

function updateColorUi() {
  const current = (store.get("accent") || "").toLowerCase();
  for (const sw of $$(".swatch")) sw.setAttribute("aria-checked", String(sw.dataset.value === current));
  const value = normalizeColor(getAccent()) || "#3d8bff";
  const input = $("#color-input");
  if (input) input.value = value;
  const code = $("#color-value");
  if (code) code.textContent = value;
  const motion = reducedMotion() ? "reduced" : "full";
  for (const btn of $$("[data-motion]", $("#color-panel") || document)) {
    btn.setAttribute("aria-pressed", String(btn.dataset.motion === motion));
  }
}

export function initTheme() {
  const themeButton = $("#theme-toggle");
  themeButton?.addEventListener("click", (event) => {
    const rect = themeButton.getBoundingClientRect();
    toggleTheme({ x: event.clientX || rect.left + rect.width / 2, y: event.clientY || rect.top + rect.height / 2 });
  });

  const toggle = $("#color-toggle");
  const panel = $("#color-panel");
  const swatches = $("#swatches");
  for (const { name, value } of SWATCHES) {
    swatches.append(
      h("button", {
        class: "swatch", type: "button", role: "radio", "aria-label": name, title: name,
        dataset: { value }, vars: { "--sw": value },
        onclick: () => setAccent(value),
      }),
    );
  }
  const input = $("#color-input");
  input.addEventListener("input", () => setAccent(input.value));
  $("#color-reset").addEventListener("click", () => setAccent(null));
  for (const btn of $$("[data-motion]", panel)) btn.addEventListener("click", () => setMotion(btn.dataset.motion));

  const close = () => {
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
  };
  toggle.addEventListener("click", (event) => {
    event.stopPropagation();
    const open = panel.hidden;
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) emit("pf:popover", "color");
  });
  document.addEventListener("click", (event) => {
    if (!panel.hidden && !panel.contains(event.target) && event.target !== toggle) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      close();
      toggle.focus();
    }
  });
  document.addEventListener("pf:popover", (event) => { if (event.detail !== "color") close(); });

  updateThemeUi();
  updateColorUi();
}
