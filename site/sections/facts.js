import { html } from "../html.js";

export const facts = ({ facts: list, numbers }) => html`
  <section class="facts" id="fun-facts" aria-labelledby="facts-titel">
    <div class="facts-head">
      <h2 id="facts-titel">Was kommt hier raus?</h2>
      <p>Echtes JavaScript. Erst raten, dann aufklappen. Die Antworten hat das Bauskript dieser Seite ausgerechnet.</p>
      <h3>Diese Seite in Zahlen</h3>
      <dl class="numbers">${numbers.map(([label, value]) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`)}</dl>
    </div>
    <div class="quiz">${list.map((f) => html`
      <details>
        <summary><code lang="en">${f.code}</code></summary>
        <p><samp>${f.result}</samp></p>
        <p>${f.why}</p>
      </details>`)}
    </div>
  </section>`;
