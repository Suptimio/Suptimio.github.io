import { period } from "../../js/lib/period.js";
import { rows } from "../../js/lib/time.js";
import { html } from "../html.js";

const LANES = [["Studium", "studium"], ["Arbeit", "arbeit"], ["Lehre", "lehre"]];

const span = ({ entry, row }) => html`
        <li class="span" data-id="${entry.id}" data-from="${entry.from}" data-to="${entry.to ?? ""}" data-row="${row}">
          <a href="#${entry.lead ? entry.id : "zeitachse"}"><b>${entry.title}</b> <span>${entry.place ?? entry.lead}</span> <time>${period(entry)}</time></a>
        </li>`;
const lane = (title, list, kind) => html`
      <section class="lane" data-lane="${kind}" data-rows="${Math.max(...list.map((x) => x.row)) + 1}">
        <h3>${title}</h3>
        <ul>${list.map(span)}</ul>
      </section>`;

const skill = ({ name, in: used }) => html`<li>${used
  ? html`<button type="button" data-in="${used.join(" ")}" aria-pressed="false">${name}</button>`
  : html`<span>${name}</span>`}</li>`;

export const timeline = ({ projects, stations, skills, days }) => html`
  <section class="overview" id="werdegang" aria-labelledby="werdegang-titel" data-trace>
    <div class="overview-head">
      <h2 id="werdegang-titel">Was ich wann gemacht habe</h2>
      <p>Welche Station in welche Zeile kommt, entscheidet ein Greedy-Algorithmus: nach Beginn sortieren, dann immer die erste freie Zeile nehmen. So brauchen Studium, Arbeit und Lehre so wenige Zeilen wie möglich.</p>
    </div>
    <div class="timeline" id="zeitachse" data-timeline>
      <div class="tools" hidden>
        <p class="readout" aria-hidden="true"></p>
        <div class="ranges" role="group" aria-label="Zeitraum">
          <button type="button" data-range="alles">Alles</button>
          <button type="button" data-range="studium">Seit dem Abitur</button>
          <button type="button" data-range="jahr">2026</button>
          <button type="button" data-range="wochen">Letzte Wochen</button>
        </div>
        <div class="zoom">
          <button type="button" data-zoom="1.6" aria-label="Verkleinern"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10h11"/></svg></button>
          <button type="button" data-zoom="0.625" aria-label="Vergrößern"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10h11M10 4.5v11"/></svg></button>
        </div>
      </div>
      <div class="viewport" tabindex="0" role="region" aria-label="Zeitachse. Pfeiltasten verschieben, Plus und Minus zoomen">
        <canvas aria-hidden="true"></canvas>
        <div class="lanes">${LANES.map(([title, kind]) => lane(title, rows(stations.filter((s) => s.kind === kind)), kind))}
          ${lane("Projekte", rows(projects, true), "projekte")}
          <section class="lane commits-lane" data-lane="commits" data-rows="1">
            <h3>Öffentliche Commits</h3>
            <ul>${days.map(([date, count]) => html`<li class="day" data-day="${date}" data-count="${count}"></li>`)}</ul>
          </section>
        </div>
        <div class="playhead" aria-hidden="true"><span></span></div>
      </div>
    </div>
    <section class="skills" id="uebersicht" aria-labelledby="kenntnisse-titel">
      <h2 id="kenntnisse-titel">Kenntnisse</h2>
      <dl>${skills.map(({ group, items }) => html`
        <div><dt>${group}</dt><dd><ul>${items.map(skill)}</ul></dd></div>`)}
      </dl>
    </section>
  </section>`;
