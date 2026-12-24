import { html } from "../html.js";

export const hero = ({ profile }) => html`
  <section class="hero" id="oben" data-stratum="himmel">
    <h1>${profile.name.split(" ").map((word, i) => html`${i ? " " : ""}<span data-perch>${word}</span>`)}</h1>
    <div class="hero-text">
      <p class="lead" data-flat>${profile.headline}</p>
      <p data-flat>${profile.now}</p>
      <p data-flat>${profile.open}</p>
    </div>
  </section>`;
