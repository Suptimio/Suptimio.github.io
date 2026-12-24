import { html } from "../html.js";

export const hero = ({ profile }) => html`
  <section class="hero" id="oben">
    <div class="hero-sky" data-sky></div>
    <h1 data-name>${profile.name.split(" ").map((word, i) => html`${i ? " " : ""}<span>${word}</span>`)}</h1>
    <div class="hero-text" data-wire="0.16">
      <p class="lead" data-calm>${profile.headline}</p>
      <p data-calm>${profile.now}</p>
      <p data-calm>${profile.open}</p>
    </div>
  </section>`;
