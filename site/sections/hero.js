import { html } from "../html.js";

// data-calm: über diesem Text wird der Schwarm blass und zieht außen herum. data-air: hier fliegt er.
export const hero = ({ profile, LINES_PER_DOT }) => html`
  <section class="hero" id="oben">
    <div class="hero-text" data-calm>
      <h1>${profile.name}</h1>
      <p class="hero-lead">${profile.headline}</p>
      <p class="hero-actions">
        <a class="button full" href="#projekte">Projekte ansehen</a>
        <button class="button" type="button" data-print hidden>Lebenslauf als PDF</button>
        <a class="button" href="mailto:${profile.email}">E-Mail schreiben</a>
      </p>
    </div>
    <div class="hero-air" data-air><p data-calm>Jeder Punkt steht für ${LINES_PER_DOT} Zeilen Code aus meinen Projekten. Weiter unten findet jeder seinen Platz.</p></div>
    <dl class="hero-facts" data-calm>${profile.facts.map(([term, value]) => html`<div><dt>${term}</dt><dd>${value}</dd></div>`)}</dl>
  </section>`;
