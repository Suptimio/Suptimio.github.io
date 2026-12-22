import { html } from "../html.js";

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

const project = ({ recent, source }) => (p) => html`
  <article class="project" id="${p.id}" aria-labelledby="${p.id}-titel">
    <div class="project-text">
      <h3 id="${p.id}-titel">${p.title}</h3>
      <p class="lead">${p.lead}</p>
      <p>${p.text}</p>
      <dl>${p.facts.map(([term, value]) => html`<div><dt>${term}</dt><dd>${value}</dd></div>`)}</dl>
      <p class="links">${p.links.map(link)}</p>
      ${recent[p.repo] ? commits(recent[p.repo]) : ""}
      ${p.note ? html`<p class="note">${p.note.text} <a href="${p.note.link.href}">${p.note.link.label}</a>.</p>` : ""}
    </div>
    <div class="shots">
      ${(p.shots ?? []).map(shot(p))}
      ${p.id === "website" ? html`<pre class="source" tabindex="0" aria-label="Quelltext: So sieht ein Projekteintrag aus"><code>${source}</code></pre>` : ""}
    </div>
  </article>`;

export const projectList = ({ projects, recent, source }) => html`
  <section class="projects" id="projekte" aria-labelledby="projekte-titel">
    <h2 id="projekte-titel">Was ich gebaut habe</h2>
    ${projects.map(project({ recent, source }))}
  </section>`;
