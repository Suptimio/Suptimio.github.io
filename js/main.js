import { copy, printCv } from "./modules/actions.js";
import demo from "./modules/demo.js";
import search from "./modules/search.js";
import strip from "./modules/strip.js";
import theme from "./modules/theme.js";
import timeline from "./modules/timeline.js";
import trace from "./modules/trace.js";

// Welches Modul zu welchem Element gehört. Neues Verhalten: Datei in modules/ anlegen und hier eintragen.
const MODULES = {
  "[data-theme-toggle]": theme,
  "[data-timeline]": timeline,
  "[data-trace]": trace,
  "[data-strip]": strip,
  "[data-demo]": demo,
  "[data-copy]": copy,
  "[data-print]": printCv,
  "#suche": search,
};
for (const [selector, start] of Object.entries(MODULES)) {
  document.querySelectorAll(selector).forEach((el) => start(el));
}
