import { html } from "../html.js";

export const rules = ({ rules: list }) => html`
  <section class="rules" id="schwarm" aria-labelledby="schwarm-titel">
    <div class="rules-text" data-calm>
      <h2 id="schwarm-titel">Diesen Schwarm führt niemand</h2>
      <p>Hinter der Seite fliegen gerade <span data-count>ein paar Hundert</span> Vögel. Keiner kennt das Ziel. Jeder achtet nur auf die sieben, die ihm am nächsten sind, und hält sich an drei Regeln.</p>
      <div class="switches">${list.map((r) => html`
        <button type="button" role="switch" aria-checked="true" data-rule="${r.id}" disabled><i></i><b>${r.title}</b><small>${r.without}</small></button>`)}
      </div>
      <p>So mag ich Software auch: ein paar klare Regeln, und der Rest läuft von allein. Dein Zeiger ist übrigens der Falke.</p>
      <p class="fine">Die Regeln hat Craig Reynolds 1987 aufgeschrieben. Dass echte Stare auf sechs bis sieben Nachbarn achten, haben Forscher 2008 über Rom gemessen.</p>
    </div>
    <div class="rules-sky" data-sky></div>
  </section>`;
