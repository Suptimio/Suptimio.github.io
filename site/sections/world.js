import { chainFrom } from "../../js/world/bus.js";
import { html } from "../html.js";
import { view } from "../view.js";

// Die Welt liegt hinter der ganzen Seite, gezeichnet wird sie von js/modules/world.js.
export const world = () => html`  <div class="world" id="welt" aria-hidden="true"><div class="world-sheet"></div><canvas></canvas></div>`;

export const links = ({ triggers, chains, events, finds }) => html`
  <section class="tie" id="zusammenhang" aria-labelledby="zusammenhang-titel">
    <div class="tie-text" data-flat>
      <h2 id="zusammenhang-titel">Hier hängt alles zusammen</h2>
      <p>Der Wind dreht die Räder, die Räder machen Strom, vom Strom fahren die Züge. Was oben als Regen fällt, tropft unten in den See. Dabei kennt kein Teil das andere: Jedes ruft nur aus, was es gerade tut, und wer zuhört, reagiert. In der Softwareentwicklung heißt das Publish/Subscribe.</p>
      <ul class="triggers">${triggers.map((t) => html`
        <li><button class="button" type="button" data-trigger="${t.id}" disabled>${t.title}</button><p>${chainFrom(t.id, chains).slice(1).map((e, i) => html`${i ? " → " : ""}<span data-event="${e}">${events[e]}</span>`)}</p><small>${t.how}</small></li>`)}
      </ul>
    </div>
    ${view("land", "", finds)}
  </section>`;
