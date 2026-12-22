import { period } from "../../js/lib/period.js";
import { html } from "../html.js";

// data-id und data-in verknüpfen Projekte, Stationen und Kenntnisse. js/modules/trace.js macht das sichtbar.
const skill = ({ name, in: used }) => html`<li>${used
  ? html`<button type="button" data-in="${used.join(" ")}" aria-pressed="false">${name}</button>`
  : html`<span>${name}</span>`}</li>`;

export const overview = ({ profile, projects, stations, skills }) => html`
  <section class="overview" id="oben">
    <div class="name" data-smear><h1>${profile.name}</h1></div>
    <div class="intro">
      <p>${profile.headline}</p>
      <p>${profile.now}</p>
    </div>
    <div class="index" id="uebersicht" data-trace>
      <section class="index-projects" aria-labelledby="i-projekte">
        <h2 id="i-projekte">Projekte</h2>
        <ul>${projects.map((p) => html`
          <li data-id="${p.id}"><a href="#${p.id}"><b>${p.title}</b><span>${p.lead}</span></a></li>`)}
        </ul>
      </section>
      <section class="index-stations" aria-labelledby="i-stationen">
        <h2 id="i-stationen">Werdegang</h2>
        <ul>${stations.map((s) => html`
          <li data-id="${s.id}"><time>${period(s)}</time><b>${s.title}</b><span>${s.place}</span></li>`)}
        </ul>
      </section>
      <section class="index-skills" aria-labelledby="i-kenntnisse">
        <header><h2 id="i-kenntnisse">Kenntnisse</h2><p>Fett: hier zu sehen</p></header>
        <dl>${skills.map(({ group, items }) => html`
          <div><dt>${group}</dt><dd><ul>${items.map(skill)}</ul></dd></div>`)}
        </dl>
      </section>
    </div>
  </section>`;
