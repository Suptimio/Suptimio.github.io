import { sleep, whenSeen } from "../lib/seen.js";
import { paused } from "./pause.js";

// Spielt nach, wie sich der Editor vor und nach der Änderung anfühlt: Jeder Buchstabe wartet, bis der vorige fertig ist.
export default function typing(root) {
  const field = root.querySelector("label"), input = field.querySelector("input");
  const lanes = [...root.querySelectorAll("[data-delay]")].map((el) => ({
    delay: Number(el.dataset.delay), out: el.querySelector(".typed span"), walked: el.querySelector(".walked"), waiting: [], busy: false,
  }));

  async function work(lane) {
    if (lane.busy) return;
    lane.busy = true;
    while (lane.waiting.length) {
      if (!paused()) lane.walked.animate({ clipPath: ["inset(0 0 100% 0)", "inset(0 0 0 0)"], opacity: [1, 1] }, { duration: lane.delay, easing: "steps(12)" });
      await sleep(lane.delay);
      lane.out.textContent = lane.waiting.shift();
    }
    lane.busy = false;
  }
  const type = (text) => lanes.forEach((lane) => { lane.waiting.push(text); work(lane); });

  input.addEventListener("input", () => type(input.value));
  field.hidden = false;
  whenSeen(root, async () => {
    const sample = root.dataset.typing;
    if (paused()) return type(sample);
    for (let i = 1; i <= sample.length && !input.value; i += 1) { type(sample.slice(0, i)); await sleep(110); }
  });
}
