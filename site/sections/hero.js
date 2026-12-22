import { html } from "../html.js";

export const hero = ({ profile }) => html`
  <section class="hero" id="oben" data-life>
    <h1>${profile.name}</h1>
    <canvas aria-hidden="true"></canvas>
    <div class="hero-tools">
      <p data-status></p>
      <div class="set" role="group" aria-label="Game of Life">
        <button type="button">Start</button><button type="button">Schritt</button><button type="button">Zurück</button>
      </div>
    </div>
    <div class="hero-text">
      <div class="who">
        <p>${profile.headline}</p>
        <p>${profile.now}</p>
      </div>
      <p class="rule">Mein Name oben ist ein Startmuster für Conways Game of Life. Eine Zelle überlebt mit zwei oder drei Nachbarn, bei genau drei entsteht eine neue. Mehr Regeln gibt es nicht. Fahr darüber, dann fängt er an zu leben.</p>
    </div>
  </section>`;
