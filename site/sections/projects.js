import { html } from "../html.js";
import { studySection } from "./study.js";
import { system } from "./system.js";

const image = (shot, className) => html`<img class="${className}" src="assets/${shot.src}" width="${shot.width}" height="${shot.height}" alt="${shot.alt}" draggable="false" loading="lazy">`;

const shot = (project) => (s, i) => html`
  <div class="shot" data-shape="${s.width > s.height ? "wide" : "phone"}">
    ${s.dark ? [image(s, "on-light"), image({ ...s, src: s.dark }, "on-dark")] : image(s, "")}
    ${i === 0 && project.demo ? html`<button class="button" type="button" data-demo="${project.id}" hidden>${project.demo.label}</button>` : ""}
  </div>`;

const link = ({ label, href }) => (href.startsWith("demos/")
  ? html`<a href="${href}" target="_blank" rel="noopener">${label}</a>`
  : html`<a href="${href}">${label}</a>`);

const commits = (list) => html`
      <h4>Letzte Commits</h4>
      <ol class="commits">${list.map(({ message, date, url }) => html`<li><time datetime="${date}">${date.slice(0, 10).split("-").reverse().join(".")}</time><a href="${url}" lang="en">${message}</a></li>`)}</ol>`;

// Die Prüfungen aus js/lib/tests.js, zum Selberstarten
const tests = html`
      <div class="tests">
        <button class="button" type="button" data-tests hidden>Tests im Browser ausführen</button>
        <ol aria-live="polite"></ol>
      </div>`;

const project = ({ recent, systems, study, LINES_PER_DOT }) => (p) => html`
  <article class="project" id="${p.id}" aria-labelledby="${p.id}-titel" data-line="${p.id}">
    <div class="project-text">
      <h3 id="${p.id}-titel">${p.title}</h3>
      <p class="lead">${p.lead}</p>
      <p>${p.text}</p>
      <p class="links">${p.links.map(link)}</p>
    </div>
    <div class="project-facts">
      <dl>${p.facts.map(([term, value]) => html`<div><dt>${term}</dt><dd>${value}</dd></div>`)}</dl>
      ${recent[p.repo] ? commits(recent[p.repo]) : ""}
      ${p.note ? html`<p class="fine">${p.note.text} <a href="${p.note.link.href}">${p.note.link.label}</a>.</p>` : ""}
    </div>
    <div class="shots" data-count-shots="${p.shots.length}">${p.shots.map(shot(p))}</div>
    ${system(p.id, systems[p.id], LINES_PER_DOT, p.id === "website" ? tests : "")}
    ${study.project === p.id ? studySection(study) : ""}
  </article>`;

export const projectList = (content) => html`
  <section class="projects" id="projekte" aria-labelledby="projekte-titel">
    <div class="section-head">
      <h2 id="projekte-titel">Vier Projekte, alle zum Ausprobieren</h2>
      <p>Zu jedem gibt es einen Streckenplan. Er zeigt, aus welchen Teilen das Projekt besteht, wie groß sie sind und wie sie zusammenarbeiten.</p>
    </div>
    ${content.projects.map(project(content))}
  </section>`;
