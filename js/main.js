import { copy, printCv } from "./modules/actions.js";
import demo from "./modules/demo.js";
import map from "./modules/map.js";
import pause from "./modules/pause.js";
import search from "./modules/search.js";
import theme from "./modules/theme.js";

// Welches Modul zu welchem Element gehört. Neues Verhalten: Datei in modules/ anlegen und hier eintragen.
const MODULES = {
  "[data-theme-toggle]": theme,
  "[data-pause]": pause,
  "[data-demo]": demo,
  "[data-copy]": copy,
  "[data-print]": printCv,
  "#suche": search,
  "#landkarte": map,
};
// Die Schrift muss vor der Karte da sein, aus ihren Buchstaben wird das Gebirge.
await document.fonts.load("700 1em Archivo").catch(() => { /* dann mit Ersatzschrift */ });
for (const [selector, start] of Object.entries(MODULES)) {
  document.querySelectorAll(selector).forEach((el) => start(el));
}
// Erst jetzt ist alles gezeichnet, css/base.css zeigt die Seite.
document.documentElement.classList.add("ready");
