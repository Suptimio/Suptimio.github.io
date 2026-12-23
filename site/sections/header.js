import { html } from "../html.js";

export const header = () => html`
  <header class="bar">
    <a class="bar-home" href="#oben">Lukas Alischer</a>
    <nav aria-label="Hauptnavigation">
      <a href="#pattern">Bilder</a>
      <a href="#projekte">Projekte</a>
      <a href="#werdegang">Werdegang</a>
      <a href="#kontakt">Kontakt</a>
    </nav>
    <button type="button" data-open-search aria-label="Suchen" title="Suchen (Strg K)" hidden>
      <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.25"/><path d="m12.5 12.5 4 4"/></svg>
    </button>
    <button class="bar-pause" type="button" data-pause aria-label="Bilder anhalten" hidden>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path class="hold" d="M7 4.5v11M13 4.5v11"/><path class="go" d="M6.5 4.2v11.6l9-5.8z"/></svg>
    </button>
    <button class="bar-theme" type="button" data-theme-toggle aria-label="Dunkles Design" aria-pressed="true" hidden>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.2c2.9 3.6 5 6.4 5 9.3a5 5 0 0 1-10 0c0-2.9 2.1-5.7 5-9.3z"/><path class="fill" d="M10 2.2v14.3a5 5 0 0 0 5-5c0-2.9-2.1-5.7-5-9.3z"/></svg>
    </button>
  </header>`;
