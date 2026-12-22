import { html } from "../html.js";

export const automation = ({ profile, automations, projects }) => html`
  <section class="automation" id="automatisierung" aria-labelledby="automatisierung-titel">
    <h2 id="automatisierung-titel">Was schon von allein läuft</h2>
    <p class="lead">Ich bin noch im Studium und habe noch kein riesiges System gebaut. Aber was sich wiederholt, lasse ich ein Programm machen, und genau das will ich auch beruflich tun.</p>
    <ul class="jobs">${automations.map((job) => html`
      <li>
        <h3>${job.when}</h3>
        ${job.trigger ? html`<code lang="en">${job.trigger}</code>` : html`<span></span>`}
        <p>${job.what}</p>
        <p class="where">${projects.find((p) => p.id === job.project).title}${job.link ? html`<a href="${job.link.href}">${job.link.label}</a>` : ""}</p>
      </li>`)}
    </ul>
    <div class="about">
      <h2>Wie ich arbeite</h2>
      ${profile.about.map((text) => html`<p>${text}</p>`)}
    </div>
  </section>`;
