// Läuft vor dem ersten Zeichnen, damit die Seite nicht im falschen Design aufblitzt.
(() => {
  let saved = new URLSearchParams(location.search).get("theme"); // mitgegeben, wenn die Seite in sich selbst läuft
  try { saved ??= localStorage.getItem("theme"); } catch { /* Speicher gesperrt */ }
  // Wer nichts gewählt hat, bekommt, was im System eingestellt ist.
  if (saved !== "light" && saved !== "dark") saved = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = saved;
  document.documentElement.classList.add("js");
})();
