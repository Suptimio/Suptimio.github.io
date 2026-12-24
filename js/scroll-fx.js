import { $$, clamp, reducedMotion } from "./util.js";

let revealObserver;

export function observeReveal(elements, { stagger = true } = {}) {
  revealObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("in");
        entry.target.dispatchEvent(new CustomEvent("reveal"));
        revealObserver.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  let lastParent = null;
  let index = 0;
  for (const el of elements) {
    if (stagger) {
      if (el.parentElement !== lastParent) {
        lastParent = el.parentElement;
        index = 0;
      }
      el.style.setProperty("--i", String(Math.min(index++, 6)));
    }
    if (reducedMotion()) {
      el.classList.add("in");
      el.dispatchEvent(new CustomEvent("reveal"));
    } else {
      revealObserver.observe(el);
    }
  }
}

export function onVisible(el, callback, threshold = 0.2) {
  if (reducedMotion()) return callback(el);
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    io.disconnect();
    callback(el);
  }, { threshold });
  io.observe(el);
}

export function countUp(el, target, { duration = 1400, suffix = "" } = {}) {
  if (reducedMotion() || !Number.isFinite(target)) {
    el.textContent = `${Number.isFinite(target) ? target.toLocaleString("de-DE") : target}${suffix}`;
    return;
  }
  const start = performance.now();
  const frame = (now) => {
    const t = clamp((now - start) / duration, 0, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = `${Math.round(target * eased).toLocaleString("de-DE")}${suffix}`;
    if (t < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export function initScrollFx() {
  observeReveal($$(".reveal"));
  let ticking = false;
  const update = () => {
    ticking = false;
    const h = innerHeight;
    for (const line of $$(".timeline")) {
      const rect = line.getBoundingClientRect();
      line.style.setProperty("--line", clamp((h * 0.75 - rect.top) / rect.height, 0, 1).toFixed(3));
      for (const li of line.children) if (li.getBoundingClientRect().top < h * 0.75) li.classList.add("in");
    }
  };
  const request = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  update();
}
