import { html } from "../html.js";
import { view } from "../view.js";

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

const project = (recent, finds) => (p) => html`${p.view ? view(p.view, p.stratum, finds) : ""}
  <article class="project" id="${p.id}" aria-labelledby="${p.id}-titel">
    <div class="project-text" data-flat>
      <h3 id="${p.id}-titel">${p.title}</h3>
      <p class="lead">${p.lead}</p>
      <p>${p.text}</p>
      <p class="links">${p.links.map(link)}</p>
    </div>
    <div class="shots" data-flat data-count-shots="${p.shots.length}">${p.shots.map(shot(p))}</div>
    <div class="project-facts" data-flat>
      <dl>${p.facts.map(([term, value]) => html`<div><dt>${term}</dt><dd>${value}</dd></div>`)}</dl>
      ${recent[p.repo] ? commits(recent[p.repo]) : ""}
      ${p.note ? html`<p class="fine">${p.note.text} <a href="${p.note.link.href}">${p.note.link.label}</a>.</p>` : ""}
    </div>
  </article>`;

export const projectList = ({ projects, recent, finds }) => html`
  <section class="projects" id="projekte" aria-labelledby="projekte-titel">
    ${view("roots", "erde", finds)}
    <h2 id="projekte-titel" data-flat>Unter der Oberfläche liegen vier Projekte, alle kannst du starten</h2>
    ${projects.map(project(recent, finds))}
  </section>`;
