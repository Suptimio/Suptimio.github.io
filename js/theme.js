// Läuft vor dem ersten Zeichnen, damit die Seite nicht im falschen Design aufblitzt.
(() => {
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch { /* Speicher gesperrt: hell */ }
  document.documentElement.dataset.theme = saved === "dark" ? "dark" : "light";
  document.documentElement.classList.add("js");
})();
