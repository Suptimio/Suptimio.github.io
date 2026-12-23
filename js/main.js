import { copy, printCv } from "./modules/actions.js";
import demo from "./modules/demo.js";
import pause from "./modules/pause.js";
import picture from "./modules/picture.js";
import search from "./modules/search.js";
import theme from "./modules/theme.js";

// Welches Modul zu welchem Element gehört. Neues Verhalten: Datei in modules/ anlegen und hier eintragen.
const MODULES = {
  "[data-theme-toggle]": theme,
  "[data-pause]": pause,
  "[data-picture]": picture,
  "[data-demo]": demo,
  "[data-copy]": copy,
  "[data-print]": printCv,
  "#suche": search,
};
// Die Schrift muss vor den Bildern da sein, das erste zeichnet ihre Umrisse nach.
await Promise.all(["800 1em Recursive", "400 1em Recursive"].map((font) => document.fonts.load(font))).catch(() => { /* dann mit Ersatzschrift */ });
for (const [selector, start] of Object.entries(MODULES)) {
  document.querySelectorAll(selector).forEach((el) => start(el));
}
// Erst jetzt ist alles gezeichnet, css/base.css zeigt die Seite.
document.documentElement.classList.add("ready");
