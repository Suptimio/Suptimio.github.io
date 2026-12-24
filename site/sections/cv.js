import { period } from "../../js/lib/period.js";
import { html } from "../html.js";

export const automation = ({ automations, projects }) => html`
  <section class="auto" id="automatisierung" aria-labelledby="automatisierung-titel">
    <h2 id="automatisierung-titel" data-flat>Fährt nach Fahrplan, auch nachts</h2>
    <div class="rail" data-rail><i data-stop></i></div>
    <ul class="jobs" data-flat>${automations.map((job) => html`
      <li><b>${job.when}</b><p>${job.what} <span>${projects.find((p) => p.id === job.project).title}${job.link ? html`, <a href="${job.link.href}">${job.link.label}</a>` : ""}</span></p></li>`)}
    </ul>
  </section>`;

export const about = ({ profile }) => html`
  <section class="about" id="ueber" aria-label="Über mich">
    <i class="stop-c" data-stop></i>
    <div class="about-text" data-flat>${profile.about.map((text, i) => html`<p class="${i ? "" : "about-lead"}">${text}</p>`)}</div>
    <i class="stop-d" data-stop></i>
  </section>`;

export const path = ({ stations }) => html`
  <section class="path" id="werdegang" aria-labelledby="werdegang-titel">
    <h2 id="werdegang-titel" data-flat>Der Weg bis hierher</h2>
    <ol class="stations">${stations.map((s) => html`
      <li id="${s.id}"><i data-stop></i><div data-flat><time>${period(s)}</time><b>${s.title}</b><p>${s.place}${s.place.endsWith(".") ? "" : "."} <small>${s.note}</small></p></div></li>`)}
    </ol>
  </section>`;

export const skillList = ({ skills }) => html`
  <section class="know" id="kenntnisse" aria-labelledby="kenntnisse-titel">
    <i class="stop-e" data-stop></i>
    <div class="know-text" data-flat>
      <h2 id="kenntnisse-titel">Im Rucksack</h2>
      <dl class="skills">${skills.map(({ group, items }) => html`
        <div><dt>${group}</dt><dd>${items.map((s) => s.name).join(", ")}</dd></div>`)}
      </dl>
    </div>
  </section>`;
