export function copy(button) {
  const label = button.textContent;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = "Adresse kopiert";
    } catch {
      button.textContent = "Kopieren nicht möglich";
    }
    setTimeout(() => { button.textContent = label; }, 2000);
  });
  button.hidden = false;
}

export function printCv(button) {
  button.addEventListener("click", () => print());
  button.hidden = false;
}
