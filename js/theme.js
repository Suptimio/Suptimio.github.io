// Läuft vor dem ersten Zeichnen, damit die Seite nicht im falschen Design aufblitzt.
(() => {
  let saved = new URLSearchParams(location.search).get("theme"); // mitgegeben, wenn die Seite in sich selbst läuft
  try { saved ??= localStorage.getItem("theme"); } catch { /* Speicher gesperrt: Systemeinstellung gilt */ }
  const dark = saved ? saved === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.classList.add("js");
})();
