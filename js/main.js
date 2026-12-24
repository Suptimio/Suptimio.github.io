import { copy, printCv } from "./modules/actions.js";
import demo from "./modules/demo.js";
import pause from "./modules/pause.js";
import scene from "./modules/scene.js";
import search from "./modules/search.js";
import sky from "./modules/sky.js";
import theme from "./modules/theme.js";

// Welches Modul zu welchem Element gehört. Neues Verhalten: Datei in modules/ anlegen und hier eintragen.
const MODULES = {
  "[data-theme-toggle]": theme,
  "[data-pause]": pause,
  "[data-demo]": demo,
  "[data-copy]": copy,
  "[data-print]": printCv,
  "#suche": search,
  "#himmel": sky,
  "[data-scene]": scene,
};
// Die Schrift muss vor dem Himmel da sein, die Vögel landen auf ihren Buchstaben.
await document.fonts.load("300 1em 'Mona Sans'").catch(() => { /* dann mit Ersatzschrift */ });
for (const [selector, start] of Object.entries(MODULES)) {
  document.querySelectorAll(selector).forEach((el) => start(el));
}
// Erst jetzt ist alles gezeichnet, css/base.css zeigt die Seite.
document.documentElement.classList.add("ready");
