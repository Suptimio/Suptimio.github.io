import { html } from "../html.js";
import { code } from "./pictures.js";

export const hero = ({ profile, pictures }) => {
  const p = pictures.find(({ id }) => id === "fourier");
  return html`
  <section class="hero" id="oben" data-picture="${p.id}">
    <h1>${profile.name}</h1>
    <canvas role="img" aria-label="${p.alt}"></canvas>
    <div class="hero-text">
      <div class="who">
        <p>${profile.headline}</p>
        <p>${profile.now}</p>
      </div>
      <div class="words" id="${p.id}">
        <h2>${p.title}</h2>
        <p>${p.about}</p>
        <p class="hint">${p.hint}</p>
      </div>
      ${code(p)}
    </div>
  </section>`;
};
