import { period } from "../../js/lib/period.js";
import { html } from "../html.js";

export const cv = ({ profile, stations, skills, automations, projects }) => html`
  <section class="cv" id="werdegang" aria-labelledby="werdegang-titel">
    <h2 id="werdegang-titel">Was ich bisher gemacht habe</h2>
    <ol class="stations">${stations.map((s) => html`
      <li id="${s.id}"><time>${period(s)}</time><b>${s.title}</b><span>${s.place}</span></li>`)}
    </ol>
    <h2 id="kenntnisse">Womit ich arbeite</h2>
    <dl class="skills">${skills.map(({ group, items }) => html`
      <div><dt>${group}</dt><dd>${items.map((s) => s.name).join(", ")}</dd></div>`)}
    </dl>
    <h2 id="automatisierung">Was schon von allein läuft</h2>
    <ul class="jobs">${automations.map((job) => html`
      <li><b>${job.when}</b><p>${job.what} <span>${projects.find((p) => p.id === job.project).title}${job.link ? html`, <a href="${job.link.href}">${job.link.label}</a>` : ""}</span></p></li>`)}
    </ul>
    <h2>Wie ich arbeite</h2>
    <div class="about">${profile.about.map((text) => html`<p>${text}</p>`)}</div>
  </section>`;
