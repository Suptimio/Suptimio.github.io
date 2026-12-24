import { copy, printCv } from "./modules/actions.js";
import demo from "./modules/demo.js";
import pause from "./modules/pause.js";
import search from "./modules/search.js";
import theme from "./modules/theme.js";
import world from "./modules/world.js";

// Welches Modul zu welchem Element gehört. Neues Verhalten: Datei in modules/ anlegen und hier eintragen.
const MODULES = {
  "[data-theme-toggle]": theme,
  "[data-pause]": pause,
  "[data-demo]": demo,
  "[data-copy]": copy,
  "[data-print]": printCv,
  "#suche": search,
  "#welt": world,
};
// Die Schrift muss vor der Welt da sein, auf ihren Buchstaben landen die Vögel.
await document.fonts.load("800 1em Recursive").catch(() => { /* dann mit Ersatzschrift */ });
for (const [selector, start] of Object.entries(MODULES)) {
  document.querySelectorAll(selector).forEach((el) => start(el));
}
// Erst jetzt ist alles gezeichnet, css/base.css zeigt die Seite.
document.documentElement.classList.add("ready");
