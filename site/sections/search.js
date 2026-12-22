import { html } from "../html.js";

export const search = () => html`
  <dialog class="search" id="suche" aria-label="Suche">
    <input type="search" role="combobox" aria-expanded="true" aria-controls="treffer" aria-label="Alles durchsuchen" placeholder="Java, Team, Praktikum, drucken" autocomplete="off" spellcheck="false">
    <div class="hits" id="treffer" role="listbox" aria-label="Treffer"></div>
    <p class="search-status" role="status"></p>
  </dialog>`;
