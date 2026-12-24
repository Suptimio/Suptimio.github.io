import { copy, printCv } from "./modules/actions.js";
import demo from "./modules/demo.js";
import flock from "./modules/flock.js";
import pause from "./modules/pause.js";
import ride from "./modules/ride.js";
import search from "./modules/search.js";
import runTests from "./modules/tests.js";
import theme from "./modules/theme.js";
import typing from "./modules/typing.js";

// Welches Modul zu welchem Element gehört. Neues Verhalten: Datei in modules/ anlegen und hier eintragen.
const MODULES = {
  "[data-theme-toggle]": theme,
  "[data-pause]": pause,
  "[data-demo]": demo,
  "[data-copy]": copy,
  "[data-print]": printCv,
  "[data-ride]": ride,
  "[data-typing]": typing,
  "[data-tests]": runTests,
  "#suche": search,
  "[data-flock]": flock,
};
for (const [selector, start] of Object.entries(MODULES)) {
  document.querySelectorAll(selector).forEach((el) => start(el));
}
// Erst jetzt ist alles bereit, css/base.css zeigt die Seite.
document.documentElement.classList.add("ready");
