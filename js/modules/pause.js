import { still } from "../lib/motion.js";

// Wer im System weniger Bewegung eingestellt hat, bekommt Standbilder und kann sie selbst starten.
let stopped = still.matches;
export const paused = () => stopped;

export default function pause(button) {
  const show = () => {
    button.setAttribute("aria-label", stopped ? "Bilder starten" : "Bilder anhalten");
    button.classList.toggle("stopped", stopped);
  };
  button.addEventListener("click", () => { stopped = !stopped; show(); dispatchEvent(new Event("pausechange")); });
  show();
  button.hidden = false;
}
