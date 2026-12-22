import { html } from "../html.js";

export const contact = ({ profile }) => {
  const [user, host] = profile.email.split("@");
  return html`
  <section class="contact" id="kontakt" aria-labelledby="kontakt-titel">
    <h2 id="kontakt-titel">Schreib mir</h2>
    <a class="mail" href="mailto:${profile.email}">${user}<wbr>@${host}</a>
    <div class="actions">
      <button class="button" type="button" data-copy="${profile.email}" hidden>Adresse kopieren</button>
      <button class="button" type="button" data-print hidden>Lebenslauf drucken</button>
      ${profile.links.map((l) => html`<a class="button" href="${l.href}">${l.label}</a>`)}
    </div>
  </section>`;
};

export const footer = ({ profile }) => html`
  <footer class="foot">
    <p>© 2026 ${profile.name}</p>
    <p hidden>Unixzeit <span data-clock></span></p>
    <nav aria-label="Rechtliches">
      <a href="${profile.source}">Code dieser Seite</a>
      <a href="datenschutz.html">Datenschutz</a>
      <a href="datenschutz.html#lizenzen">Lizenzen und Quellen</a>
    </nav>
  </footer>`;
