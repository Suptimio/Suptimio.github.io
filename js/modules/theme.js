import { inkFrames } from "../lib/ink.js";
import { still } from "../lib/motion.js";

const root = document.documentElement;
const DURATION = 1100;

// Ändert die Seite mit swap und legt das Neue als Tintenfleck ab der Stelle x, y frei.
export function reveal(x, y, swap) {
  if (!document.startViewTransition || still.matches) return swap();
  document.startViewTransition(swap).ready.then(() => {
    root.animate(inkFrames(x, y, innerWidth, innerHeight), { duration: DURATION, pseudoElement: "::view-transition-new(root)" });
  }).catch(() => { /* übersprungen, das Neue steht trotzdem */ });
}

// Andere Module können den Wechsel auslösen oder auf "themechange" reagieren.
export const toggleTheme = (x = innerWidth / 2, y = innerHeight / 2) => reveal(x, y, () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme", root.dataset.theme); } catch { /* gilt dann nur für diesen Besuch */ }
  dispatchEvent(new Event("themechange"));
});

export default function theme(button) {
  const paint = () => {
    button.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--ground").trim();
  };
  addEventListener("themechange", paint);
  button.addEventListener("click", () => {
    const box = button.getBoundingClientRect();
    toggleTheme(box.left + box.width / 2, box.top + box.height / 2);
  });
  paint();
  button.hidden = false;
}
