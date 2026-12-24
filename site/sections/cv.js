import { period } from "../../js/lib/period.js";
import { html } from "../html.js";

export const about = ({ profile }) => html`
  <section class="about" id="ueber" aria-label="Über mich">${profile.about.map((text, i) => html`
    <p class="${i ? "" : "about-lead"}">${text}</p>`)}
  </section>`;

export const path = ({ stations }) => html`
  <section class="path" id="werdegang" aria-labelledby="werdegang-titel">
    <h2 id="werdegang-titel">Werdegang</h2>
    <ol class="stations">${stations.map((s) => html`
      <li id="${s.id}"${s.to ? "" : html` data-now`}><time>${period(s)}</time><b>${s.title}</b><p>${s.place}<small>${s.place.endsWith(".") ? "" : "."} ${s.note}</small></p></li>`)}
    </ol>
  </section>`;

// Hinter jeder Kenntnis stehen die Projekte, in denen man sie nachsehen kann.
export const skillList = ({ skills, projects }) => {
  const proof = (s) => projects.filter((p) => s.in?.includes(p.id));
  const item = (s) => html`<li>${s.name}${proof(s).length ? html`<span class="proof">${projects.map((p) => (proof(s).includes(p) ? html`<a href="#${p.id}" data-line="${p.id}" title="${p.title}"><span class="hidden">${p.title}</span></a>` : html`<i></i>`))}</span>` : ""}</li>`;
  return html`
  <section class="know" id="kenntnisse" aria-labelledby="kenntnisse-titel">
    <div class="section-head">
      <h2 id="kenntnisse-titel">Kenntnisse</h2>
      <p class="legend">Die Punkte zeigen, in welchem Projekt man es nachsehen kann. ${projects.map((p) => html`<a href="#${p.id}" data-line="${p.id}">${p.title}</a> `)}</p>
    </div>
    <div class="skills">${skills.map(({ group, items }) => {
      const sorted = [...items].sort((a, b) => proof(b).length - proof(a).length);
      return html`
      <div><h3>${group}</h3><ul>${sorted.map(item)}</ul></div>`;
    })}
    </div>
  </section>`;
};
