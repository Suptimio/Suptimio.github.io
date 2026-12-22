import { copy, printCv } from "./modules/actions.js";
import cables from "./modules/cables.js";
import clock from "./modules/clock.js";
import demo from "./modules/demo.js";
import life from "./modules/life.js";
import search from "./modules/search.js";
import theme from "./modules/theme.js";
import timeline from "./modules/timeline.js";
import trace from "./modules/trace.js";
import typo from "./modules/typo.js";

// Welches Modul zu welchem Element gehört. Neues Verhalten: Datei in modules/ anlegen und hier eintragen.
const MODULES = {
  "[data-theme-toggle]": theme,
  "[data-timeline]": timeline,
  "[data-trace]": trace,
  "[data-life]": life,
  "[data-cables]": cables,
  "[data-typo]": typo,
  "[data-clock]": clock,
  "[data-demo]": demo,
  "[data-copy]": copy,
  "[data-print]": printCv,
  "#suche": search,
};
for (const [selector, start] of Object.entries(MODULES)) {
  document.querySelectorAll(selector).forEach((el) => start(el));
}
// Erst jetzt ist alles gezeichnet und die Schrift da, css/hero.css zeigt die Seite.
await document.fonts.ready;
document.documentElement.classList.add("ready");
