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

const project = ({ recent, source }) => (p) =>  html`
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
    ${(p.shots ?? []).map(shot(p))}
    ${p.id === "website" ? html`<pre class="shot source" tabindex="0" aria-label="Quelltext: So sieht ein Projekteintrag aus"><code>${source}</code></pre>` : ""}
  </article>`;

export const projectStrip = ({ projects, recent, source }) => html`
  <section class="projects" id="projekte" aria-labelledby="projekte-titel">
    <div class="projects-head">
      <h2 id="projekte-titel">Projekte</h2>
      <nav aria-label="Projekt auswählen">${projects.map((p) => html`<a href="#${p.id}" data-jump="${p.id}">${p.title}</a>`)}</nav>
      <div class="projects-arrows" hidden data-arrows>
        <button type="button" data-step="-1" aria-label="Zurück"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4.5 6.5 10l5.5 5.5"/></svg></button>
        <button type="button" data-step="1" aria-label="Weiter"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4.5 13.5 10 8 15.5"/></svg></button>
      </div>
    </div>
    <div class="strip" data-strip tabindex="0" role="region" aria-label="Projekte, seitwärts scrollen">${projects.map(project({ recent, source }))}</div>
  </section>`;
