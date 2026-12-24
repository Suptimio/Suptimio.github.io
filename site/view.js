import { html } from "./html.js";
import { relic } from "./relics.js";

// Platz für eine Szene der Welt, davor liegen ihre Fundstücke. stratum: hier beginnt eine neue Schicht.
export const view = (scene, stratum, finds) => html`
    <div class="view view-${scene}"${stratum ? html` data-stratum="${stratum}"` : ""}>
      <div class="stage" data-scene="${scene}"></div>${finds.filter((f) => f.scene === scene).map((f) => html`
      <div class="find" data-flat>${relic(f.relic)}<p><b>${f.year}</b> ${f.text}</p></div>`)}
    </div>`;
