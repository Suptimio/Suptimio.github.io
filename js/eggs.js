import { $, on, store } from "./util.js";

const EGGS = {
  konami: "Konami-Code",
  logo: "Logo-Wirbel",
  snake: "Eine Runde Snake",
  sudo: "sudo im Terminal",
  hire: "hire im Terminal",
  color: "Farbe per Terminal",
  life: "Im Life-Editor gezeichnet",
  auto: "Einen Workflow durchlaufen lassen",
};

export function initEggs({ hero, randomAccent }) {
  const found = new Set(store.get("eggs", []).filter((e) => e in EGGS));
  const counter = $("#egg-counter");
  const total = Object.keys(EGGS).length;
  const render = () => {
    if (counter) counter.textContent = found.size ? `Gefunden: ${found.size} / ${total} Easter Eggs` : `${total} Easter Eggs warten auf dich.`;
  };
  const discover = (id) => {
    if (!(id in EGGS) || found.has(id)) return;
    found.add(id);
    store.set("eggs", [...found]);
    render();
  };
  on("pf:egg", discover);
  render();

  const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let pos = 0;
  document.addEventListener("keydown", (event) => {
    if (event.target.closest?.("input, textarea, select, [contenteditable]") || hero?.playing) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    pos = key === code[pos] ? pos + 1 : key === code[0] ? 1 : 0;
    if (pos === code.length) {
      pos = 0;
      discover("konami");
      hero?.startSnake();
    }
  });

  const brand = $("#brand");
  let clicks = [];
  brand?.addEventListener("click", () => {
    const now = Date.now();
    clicks = [...clicks.filter((t) => now - t < 1500), now];
    if (clicks.length >= 5) {
      clicks = [];
      randomAccent();
      brand.classList.remove("is-wiggle");
      void brand.offsetWidth;
      brand.classList.add("is-wiggle");
      discover("logo");
    }
  });

  console.log(
    "%cHi! 👋%c\nSchön, dass du in den Quelltext schaust. Alles hier ist Vanilla JS, ohne Build-Schritt.\nTipp: ↑ ↑ ↓ ↓ ← → ← → B A",
    "font-size:20px;font-weight:700",
    "font-size:12px",
  );
}
