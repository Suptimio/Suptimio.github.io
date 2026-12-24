import { html } from "../html.js";

export const contact = ({ profile }) => {
  const [user, host] = profile.email.split("@");
  return html`
  <section class="contact" id="kontakt" aria-labelledby="kontakt-titel">
    <div class="contact-sky" data-sky></div>
    <h2 id="kontakt-titel" data-calm>Schreib mir</h2>
    <ul class="wires" data-calm>
      <li data-wire="0.75"><a class="mail" href="mailto:${profile.email}">${user}<wbr>@${host}</a> <button type="button" data-copy="${profile.email}" hidden>Adresse kopieren</button></li>${profile.links.map((l) => html`
      <li data-wire="0.6"><a href="${l.href}">${l.label}</a> <span>${l.name}</span></li>`)}
      <li class="cv-print" data-wire="0.5"><button type="button" data-print hidden>Lebenslauf drucken</button> <span>Eine Seite, auch als PDF</span></li>
    </ul>
  </section>`;
};

export const footer = ({ profile }) => html`
  <footer class="foot" data-wire="0.4">
    <p>© 2026 ${profile.name}</p>
    <nav aria-label="Rechtliches">
      <a href="${profile.source}">Code dieser Seite</a>
      <a href="datenschutz.html">Datenschutz</a>
      <a href="datenschutz.html#lizenzen">Lizenzen und Quellen</a>
    </nav>
  </footer>`;
