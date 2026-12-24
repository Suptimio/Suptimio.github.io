import { dotPath, PITCH, RADIUS } from "../../js/lib/dots.js";
import { html } from "../html.js";

const SIGNS = 24; // so viele Markdown-Zeichen zeigt die Skizze
// Früher zählte jedes Zeichen von vorne: 1, 2, 3 … ergibt ein Dreieck. Heute reicht ein Durchgang.
const rows = { before: Array.from({ length: SIGNS }, (_, i) => i + 1), after: [SIGNS] };

const sketch = (list) => {
  const points = list.flatMap((length, row) => Array.from({ length }, (_, i) => ({ x: (i + 0.5) * PITCH, y: (row + 0.5) * PITCH })));
  const d = dotPath(points), width = SIGNS * PITCH, height = list.length * PITCH;
  return html`<svg class="walk" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true"><path d="${d}" stroke-width="${RADIUS * 2}"/><path class="walked" d="${d}" stroke-width="${RADIUS * 2}"/></svg>
          <p>${points.length} Schritte bei ${SIGNS} Zeichen</p>`;
};

const code = (text, mark) => html`<pre tabindex="0"><code>${text.split("\n").map((l) => (l.includes(mark) ? html`<mark>${l}</mark>\n` : `${l}\n`))}</code></pre>`;

export const studySection = ({ title, parts, typing, code: { before, after, mark }, note, link }) => html`
  <section class="study" id="fallstudie" aria-labelledby="fallstudie-titel">
    <h3 id="fallstudie-titel">${title}</h3>
    <dl class="study-parts">${parts.map(([term, text]) => html`<div><dt>${term}</dt><dd>${text}</dd></div>`)}</dl>
    <div class="typing" data-typing="${typing.sample}">
      <label class="typing-field" hidden>Zum Ausprobieren <input type="text" maxlength="32" placeholder="Hier schnell tippen" autocomplete="off" spellcheck="false"></label>
      <div class="race">${[["Vorher", "before"], ["Nachher", "after"]].map(([label, key], i) => html`
        <div class="lane" data-delay="${typing[key]}">
          <h4>${label}, ${typing[key]} ms je Buchstabe</h4>
          <p class="typed" aria-hidden="true"><span></span></p>
          ${sketch(rows[key])}
          ${code([before, after][i], mark[i])}
        </div>`)}
      </div>
    </div>
    <p class="fine">${note} <a href="${link.href}">${link.label}</a></p>
  </section>`;
