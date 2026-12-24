import { period } from "../../js/lib/period.js";
import { html } from "../html.js";
import { view } from "../view.js";

export const automation = ({ automations, projects, finds }) => html`
  <section class="auto" id="automatisierung" aria-labelledby="automatisierung-titel">
    ${view("machine", "fels", finds)}
    <h2 id="automatisierung-titel" data-flat>Der Maschinenraum läuft auch, wenn ich schlafe</h2>
    <ul class="jobs" data-flat>${automations.map((job) => html`
      <li><b>${job.when}</b><p>${job.what} <span>${projects.find((p) => p.id === job.project).title}${job.link ? html`, <a href="${job.link.href}">${job.link.label}</a>` : ""}</span></p></li>`)}
    </ul>
  </section>`;

export const about = ({ profile, finds }) => html`
  <section class="about" id="ueber" aria-label="Über mich" data-stratum="hoehle">
    <div class="about-text" data-flat>${profile.about.map((text, i) => html`<p class="${i ? "" : "about-lead"}">${text}</p>`)}</div>
    ${view("cave", "", finds)}
  </section>`;

export const path = ({ stations }) => html`
  <section class="path" id="werdegang" aria-labelledby="werdegang-titel" data-stratum="wasser">
    <h2 id="werdegang-titel" data-flat>Wie ich hierher kam</h2>
    <ol class="stations">${stations.map((s) => html`
      <li id="${s.id}"><div data-flat><time>${period(s)}</time><b>${s.title}</b><p>${s.place}${s.place.endsWith(".") ? "" : "."} <small>${s.note}</small></p></div></li>`)}
    </ol>
  </section>`;

export const skillList = ({ skills, finds }) => html`
  <section class="know" id="kenntnisse" aria-labelledby="kenntnisse-titel" data-stratum="tiefsee">
    ${view("deep", "", finds)}
    <div class="know-text" data-flat>
      <h2 id="kenntnisse-titel">Womit ich arbeite</h2>
      <dl class="skills">${skills.map(({ group, items }) => html`
        <div><dt>${group}</dt><dd>${items.map((s) => s.name).join(", ")}</dd></div>`)}
      </dl>
    </div>
    ${view("vents", "", finds)}
  </section>`;
