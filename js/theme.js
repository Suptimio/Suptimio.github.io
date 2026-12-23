// Läuft vor dem ersten Zeichnen, damit die Seite nicht im falschen Design aufblitzt.
(() => {
  let saved = new URLSearchParams(location.search).get("theme"); // mitgegeben, wenn die Seite in sich selbst läuft
  try { saved ??= localStorage.getItem("theme"); } catch { /* Speicher gesperrt: dunkel */ }
  document.documentElement.dataset.theme = saved === "light" ? "light" : "dark";
  document.documentElement.classList.add("js");
})();
