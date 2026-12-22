import { html } from "../html.js";

export const header = () => html`
  <header class="bar">
    <a class="bar-home" href="#oben">Lukas Alischer</a>
    <nav aria-label="Hauptnavigation">
      <a href="#projekte">Projekte</a>
      <a href="#algorithmen">Algorithmen</a>
      <a href="#fun-facts">Fun Facts</a>
      <a href="#automatisierung">Automatisierung</a>
      <a href="#kontakt">Kontakt</a>
    </nav>
    <button class="bar-search" type="button" data-open-search hidden>
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.25"/><path d="m12.5 12.5 4 4"/></svg>
      <span>Suchen</span><kbd>Strg K</kbd>
    </button>
    <button class="bar-theme" type="button" data-theme-toggle aria-label="Dunkles Design" aria-pressed="false" hidden>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.2c2.9 3.6 5 6.4 5 9.3a5 5 0 0 1-10 0c0-2.9 2.1-5.7 5-9.3z"/><path class="fill" d="M10 2.2v14.3a5 5 0 0 0 5-5c0-2.9-2.1-5.7-5-9.3z"/></svg>
    </button>
  </header>`;
