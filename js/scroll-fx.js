import { $$, clamp, finePointer, reducedMotion } from "./util.js";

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

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/{}[]=+*#";
export function scramble(el, finalText = el.textContent) {
  if (reducedMotion()) {
    el.textContent = finalText;
    return;
  }
  const chars = [...finalText];
  const start = performance.now();
  const duration = Math.min(1100, 300 + chars.length * 28);
  el.setAttribute("aria-label", finalText);
  const frame = (now) => {
    const t = clamp((now - start) / duration, 0, 1);
    const revealCount = Math.floor(t * chars.length);
    let out = "";
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      out += i < revealCount || c === " " ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (t < 1) requestAnimationFrame(frame);
    else {
      el.textContent = finalText;
      el.removeAttribute("aria-label");
    }
  };
  requestAnimationFrame(frame);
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

export function tilt(el, { max = 4 } = {}) {
  if (!finePointer.matches) return;
  el.addEventListener("pointermove", (event) => {
    if (reducedMotion()) return;
    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    el.style.setProperty("--rx", `${((0.5 - y) * max).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((x - 0.5) * max).toFixed(2)}deg`);
  });
  el.addEventListener("pointerleave", () => {
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  });
}

export function initScrollFx() {
  observeReveal($$(".reveal"));

  const scrambleObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      scramble(entry.target);
      scrambleObserver.unobserve(entry.target);
    }
  }, { threshold: 0.6 });
  $$("[data-scramble]").forEach((el) => scrambleObserver.observe(el));

  $$("[data-tilt]").forEach((el) => tilt(el, { max: 5 }));

  const parallax = $$("[data-parallax]");
  const fades = $$("[data-fade]");
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = scrollY;
    const h = innerHeight;
    const motion = !reducedMotion();
    if (y < h * 1.2) {
      for (const el of parallax) {
        const speed = motion ? parseFloat(el.dataset.parallax) || 0 : 0;
        el.style.transform = speed ? `translate3d(0, ${(y * speed).toFixed(1)}px, 0)` : "";
      }
    }
    for (const el of fades) {
      const fade = clamp(1 - y / (h * (parseFloat(el.dataset.fade) || 0.75)), 0, 1);
      el.style.opacity = String(fade);
      el.style.visibility = fade === 0 ? "hidden" : "";
    }
    for (const el of $$("[data-depth]")) {
      const rect = el.parentElement.getBoundingClientRect();
      if (rect.bottom < -h || rect.top > h * 2) continue;
      const offset = Math.min(0, rect.top - h * 0.35);
      const max = Math.max(0, rect.height - el.offsetHeight - 160);
      const shift = Math.min(max, -offset * (parseFloat(el.dataset.depth) || 0));
      el.style.translate = motion ? `0 ${shift.toFixed(1)}px` : "";
    }
    for (const line of $$(".timeline")) {
      const rect = line.getBoundingClientRect();
      const ratio = clamp((h * 0.75 - rect.top) / rect.height, 0, 1);
      line.style.setProperty("--line", ratio.toFixed(3));
      for (const li of line.children) {
        if (li.getBoundingClientRect().top < h * 0.75) li.classList.add("in");
      }
    }
  };
  const request = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  document.addEventListener("pf:motion", request);
  update();
  return { refresh: request };
}
