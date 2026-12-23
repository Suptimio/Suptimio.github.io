import { html } from "../html.js";

const number = (p) => html`<span class="number" data-param="${p.name}" data-label="${p.label}" data-min="${p.min}" data-max="${p.max}" data-step="${p.step}" data-from="${p.from ?? ""}">${p.value.toFixed((String(p.step).split(".")[1] ?? "").length)}</span>`;
const text = (p) => html`"<input class="string" data-param="${p.name}" aria-label="${p.label}" value="${p.value}" maxlength="18" size="18" autocomplete="off" spellcheck="false">"`;

// Die Zahlen oben sind die Bedienung, darunter steht die Funktion so, wie sie läuft.
export const code = ({ params, rule }) => html`<pre class="code" lang="en" tabindex="0" aria-label="Code"><code>${params.map((p) => html`<b>${p.name}</b> = ${p.text ? text(p) : number(p)}
`)}
${rule.toString().replaceAll("\r\n", "\n")}</code></pre>`;

const picture = (p) => html`
  <section class="picture" id="${p.id}" data-picture="${p.id}" data-layout="${p.layout}" aria-labelledby="${p.id}-titel">
    <canvas role="img" aria-label="${p.alt}"></canvas>
    <div class="words">
      <h2 id="${p.id}-titel">${p.title}</h2>
      <p>${p.about}</p>
      <p class="hint">${p.hint}</p>
    </div>
    ${code(p)}
  </section>`;

// Ein oder mehrere Bilder an einer Stelle der Seite, siehe page.js
export const show = (...ids) => ({ pictures }) => ids.map((id) => picture(pictures.find((p) => p.id === id)));
