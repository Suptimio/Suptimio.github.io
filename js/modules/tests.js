import { tests } from "../lib/tests.js";

export default function runTests(button) {
  const list = button.parentElement.querySelector("ol");
  button.addEventListener("click", async () => {
    button.disabled = true;
    list.replaceChildren();
    for (const [name, run] of tests) {
      const start = performance.now(), item = document.createElement("li");
      try {
        run();
        item.textContent = `✓ ${name}, ${(performance.now() - start).toLocaleString("de-DE", { maximumFractionDigits: 1 })} ms`;
      } catch (error) {
        item.textContent = `✗ ${name}: ${error.message}`;
      }
      list.append(item);
      await new Promise((done) => { setTimeout(done, 70); }); // damit man beim Zusehen mitkommt
    }
    button.disabled = false;
  });
  button.hidden = false;
}
