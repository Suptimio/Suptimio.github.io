import { html } from "../html.js";

export const hero = ({ profile }) => html`
  <section class="hero" id="oben">
    <h1>${profile.name.split(" ").map((word, i) => html`${i ? " " : ""}<span data-peak>${word}</span>`)}</h1>
    <i class="start" data-stop></i>
    <div class="hero-text">
      <p class="lead" data-flat>${profile.headline}</p>
      <p data-flat>${profile.now}</p>
      <p data-flat>${profile.open}</p>
    </div>
  </section>`;
