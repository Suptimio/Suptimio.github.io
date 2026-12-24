import { period } from "../../js/lib/period.js";
import { html } from "../html.js";

const backdrop = (id) => html`<canvas class="scene" data-scene="${id}" aria-hidden="true"></canvas>`;

export const automation = ({ automations, projects, scenes }) => html`
  <section class="auto" id="automatisierung" aria-labelledby="automatisierung-titel">
    <h2 id="automatisierung-titel" data-calm>Läuft auch, wenn ich schlafe</h2>
    ${backdrop("slime")}
    <div class="side-sky" data-sky="away"></div>
    <ul class="jobs" data-calm>${automations.map((job) => html`
      <li data-wire="0.14"><b>${job.when}</b><p>${job.what} <span>${projects.find((p) => p.id === job.project).title}${job.link ? html`, <a href="${job.link.href}">${job.link.label}</a>` : ""}</span></p></li>`)}
    </ul>
    <p class="fine" data-calm>${scenes.slime.text}</p>
  </section>`;

export const about = ({ profile, scenes }) => html`
  <section class="about" id="ueber" aria-label="Über mich">
    <div class="about-sky" data-sky></div>
    <div class="about-text" data-calm>${profile.about.map((text, i) => html`<p class="${i ? "" : "about-lead"}">${text}</p>`)}</div>
    <div class="lake" data-sky="away">${backdrop("lake")}</div>
    <p class="fine" data-calm>${scenes.lake.text}</p>
  </section>`;

export const path = ({ stations, scenes }) => html`
  <section class="path" id="werdegang" aria-labelledby="werdegang-titel">
    <h2 id="werdegang-titel" data-calm>Mein Weg bis hierher</h2>
    <div class="side-sky tree" data-sky="away">${backdrop("tree")}</div>
    <ol class="stations" data-calm>${stations.map((s) => html`
      <li id="${s.id}" data-wire="0.16"><time>${period(s)}</time><b>${s.title}</b><p><span>${s.place}</span> <small>${s.note}</small></p></li>`)}
    </ol>
    <p class="fine" data-calm>${scenes.tree.text}</p>
  </section>`;

export const skillList = ({ skills }) => html`
  <section class="know" id="kenntnisse" aria-labelledby="kenntnisse-titel">
    <div class="know-sky" data-sky></div>
    <div class="know-flower" data-calm data-flower></div>
    <div class="know-text" data-calm>
      <h2 id="kenntnisse-titel">Womit ich umgehen kann</h2>
      <dl class="skills">${skills.map(({ group, items }) => html`
        <div><dt>${group}</dt><dd>${items.map((s) => s.name).join(", ")}</dd></div>`)}
      </dl>
      <p class="fine">Die Vögel sitzen hier wie die Kerne einer Sonnenblume: jeder 137,5 Grad weiter als der vorige. Bei genau diesem Winkel bleibt keine Lücke.</p>
    </div>
  </section>`;
