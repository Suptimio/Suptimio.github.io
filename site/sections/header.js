import { html } from "../html.js";

export const header = () => html`
  <header class="bar">
    <nav aria-label="Hauptnavigation">
      <a href="#projekte">Projekte</a>
      <a href="#kenntnisse">Kenntnisse</a>
      <a href="#werdegang">Werdegang</a>
      <a href="#kontakt">Kontakt</a>
    </nav>
  </header>`;
