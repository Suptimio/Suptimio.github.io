import { sleep, whenSeen } from "../lib/seen.js";
import { paused } from "./pause.js";

// Der Zug fährt den Weg aus content/systems.js ab. An jeder Station meldet er sich, dann hüpfen dort die Punkte (flock.js).
export default function ride(button) {
  const system = button.closest("[data-system]"), net = system.querySelector(".net"), train = net.querySelector(".train");
  const steps = [...system.querySelectorAll(".steps li")];
  let current = 0, place;

  const move = (id) => {
    const stop = net.querySelector(`[data-module="${id}"] .stop`).getBoundingClientRect(), box = net.getBoundingClientRect();
    const upright = getComputedStyle(net).getPropertyValue("--upright").trim() === "1";
    return { x: stop.x + 9 - box.x, y: stop.y + 9 - box.y, turn: upright ? 90 : 0 };
  };
  const css = ({ x, y, turn }) => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${turn}deg)`;
  const mark = (step) => steps.forEach((s) => s.classList.toggle("now", s === step));

  async function go() {
    const mine = current += 1;
    train.getAnimations().forEach((a) => a.finish());
    train.hidden = false;
    place = undefined;
    for (const step of steps) {
      const from = place && move(place), to = move(step.dataset.at);
      place = step.dataset.at;
      train.style.transform = css(to);
      if (from && !paused()) {
        const way = Math.hypot(to.x - from.x, to.y - from.y);
        await train.animate({ transform: [css(from), css(to)] }, { duration: 420 + way * 1.5, easing: "cubic-bezier(0.6, 0, 0.3, 1)" }).finished;
      }
      if (mine !== current) return;
      mark(step);
      dispatchEvent(new CustomEvent("trainstop", { detail: { system: system.dataset.system, module: place } }));
      await sleep(paused() ? 900 : 1900);
      if (mine !== current) return;
    }
    mark();
  }

  button.addEventListener("click", go);
  button.hidden = false;
  new ResizeObserver(() => { if (place) train.style.transform = css(move(place)); }).observe(net);
  // Beim ersten Vorbeikommen fährt er von selbst los, wenn die Punkte gelandet sind.
  whenSeen(net, async () => { await sleep(2200); if (!current && !paused()) go(); });
}
