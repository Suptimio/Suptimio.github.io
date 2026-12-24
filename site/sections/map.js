import { html } from "../html.js";

// Die Karte liegt hinter der ganzen Seite, gezeichnet wird sie von js/modules/map.js.
export const map = () => html`  <div class="map" id="landkarte" aria-hidden="true"><div class="map-sheet"></div><div class="map-life"></div></div>`;

export const mapSection = ({ layers }) => html`
  <section class="land" id="karte" aria-labelledby="karte-titel">
    <div class="land-text" data-flat>
      <h2 id="karte-titel">Diese Karte hat dein Browser gerade berechnet</h2>
      <p>Aus einer einzigen Zahl, der <span data-seed>2026</span>, werden Gipfel, Täler und Wälder. Oben liegt Schnee, ganz unten das Meer. Eine andere Zahl ergibt ein anderes Land.</p>
      <button class="button" type="button" data-reroll hidden>Neue Landschaft</button>
      <div class="layers">${layers.map((l) => html`
        <button type="button" role="switch" aria-checked="true" data-layer="${l.id}" disabled><i></i><b>${l.title}</b><small>${l.how}</small></button>`)}
      </div>
    </div>
    <div class="land-view"><i class="spring" data-spring></i><i class="stop-a" data-stop></i><i class="village" data-town></i><i class="stop-b" data-stop></i></div>
  </section>`;
