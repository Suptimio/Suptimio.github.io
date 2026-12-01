export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "class") el.className = value;
    else if (key === "text") el.textContent = value;
    else if (key === "dataset") Object.assign(el.dataset, value);
    else if (key === "vars") for (const [name, v] of Object.entries(value)) el.style.setProperty(name, v);
    else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2), value);
    else if (key === "style") throw new Error("Inline-Styles sind per CSP verboten – nutze vars.");
    else el.setAttribute(key, value === true ? "" : String(value));
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

const SVG_NS = "http://www.w3.org/2000/svg";
export function svg(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null) continue;
    if (key === "vars") for (const [name, v] of Object.entries(value)) el.style.setProperty(name, v);
    else el.setAttribute(key, String(value));
  }
  for (const child of children.flat()) if (child) el.append(child);
  return el;
}

export function icon(name, cls = "icon") {
  return svg("svg", { class: cls, "aria-hidden": "true" }, svg("use", { href: `assets/icons.svg#i-${name}` }));
}

export function text(value, tag = "span", cls = "") {
  const str = String(value ?? "");
  const ph = isPlaceholder(str);
  const className = [cls, ph ? "ph" : ""].filter(Boolean).join(" ") || null;
  return h(tag, { class: className, title: ph ? "Platzhalter" : null }, str);
}
export const isPlaceholder = (str) => typeof str === "string" && str.includes("PLATZHALTER");

export const store = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(`pf:${key}`);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try { localStorage.setItem(`pf:${key}`, JSON.stringify(value)); } catch { }
  },
  remove(key) {
    try { localStorage.removeItem(`pf:${key}`); } catch { }
  },
};

const systemReduced = matchMedia("(prefers-reduced-motion: reduce)");
export function reducedMotion() {
  const setting = document.documentElement.dataset.motion;
  if (setting === "reduced") return true;
  if (setting === "full") return false;
  return systemReduced.matches;
}

export const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

export function safeUrl(href) {
  if (!href) return null;
  try {
    const url = new URL(href, location.href);
    if (url.origin === location.origin) return url.href;
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export function richText(value, tag = "span") {
  const str = String(value ?? "");
  const parts = [];
  let last = 0;
  for (const m of str.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    parts.push(str.slice(last, m.index), link(m[2], m[1]));
    last = m.index + m[0].length;
  }
  parts.push(str.slice(last));
  return h(tag, {}, ...parts.filter((p) => p !== ""));
}

export function link(href, ...children) {
  const url = safeUrl(href);
  if (!url) return h("span", {}, ...children);
  const external = !url.startsWith(location.origin) && !url.startsWith("mailto:");
  return h("a", { href: url, target: external ? "_blank" : null, rel: external ? "noopener noreferrer" : null }, ...children);
}

export const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));
export const on = (name, fn) => document.addEventListener(name, (event) => fn(event.detail));

const rtf = new Intl.RelativeTimeFormat("de", { numeric: "auto" });
export function relativeTime(date) {
  const diff = (new Date(date).getTime() - Date.now()) / 1000;
  const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [unit, seconds] of units) {
    if (Math.abs(diff) >= seconds) return rtf.format(Math.round(diff / seconds), unit);
  }
  return "gerade eben";
}
export const formatDate = (date, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  new Intl.DateTimeFormat("de-DE", opts).format(new Date(date));

export function hashString(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
