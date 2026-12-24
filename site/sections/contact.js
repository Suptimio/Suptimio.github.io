import { html } from "../html.js";

export const contact = ({ profile }) => {
  const [user, host] = profile.email.split("@");
  return html`
  <section class="contact" id="kontakt" aria-labelledby="kontakt-titel">
    <i class="harbour" data-town></i>
    <i class="stop-f" data-stop></i>
    <div class="sea" data-coast>
      <div class="contact-text" data-flat>
        <h2 id="kontakt-titel">Schreib mir</h2>
        <p><a class="mail" href="mailto:${profile.email}">${user}<wbr>@${host}</a></p>
        <p class="ways">
          <button type="button" data-copy="${profile.email}" hidden>Adresse kopieren</button>${profile.links.map((l) => html`
          <a href="${l.href}">${l.label}</a>`)}
          <button type="button" data-print hidden>Lebenslauf drucken</button>
        </p>
      </div>
    </div>
  </section>`;
};

export const footer = ({ profile }) => html`
  <footer class="foot" data-flat>
    <p>© 2026 ${profile.name}</p>
    <nav aria-label="Rechtliches">
      <a href="${profile.source}">Code dieser Seite</a>
      <a href="datenschutz.html">Datenschutz</a>
      <a href="datenschutz.html#lizenzen">Lizenzen und Quellen</a>
    </nav>
  </footer>`;
