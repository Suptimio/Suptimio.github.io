import { html } from "../html.js";

export const contact = ({ profile }) => {
  const [user, host] = profile.email.split("@");
  return html`
  <section class="contact" id="kontakt" aria-labelledby="kontakt-titel">
    <h2 id="kontakt-titel">Passt das zu euch?</h2>
    <p class="contact-text">Ich suche eine Stelle als Werkstudent oder ein Thema für die Bachelorarbeit, am liebsten dort, wo Software jemandem Arbeit abnimmt.</p>
    <p><a class="mail" href="mailto:${profile.email}">${user}<wbr>@${host}</a></p>
    <p class="ways">
      <button type="button" data-copy="${profile.email}" hidden>Adresse kopieren</button>${profile.links.map((l) => html`
      <a href="${l.href}">${l.label}</a>`)}
      <button type="button" data-print hidden>Lebenslauf als PDF</button>
    </p>
  </section>`;
};

export const footer = ({ profile }) => html`
  <footer class="foot">
    <p>© 2026 ${profile.name}</p>
    <nav aria-label="Rechtliches">
      <a href="${profile.source}">Code dieser Seite</a>
      <a href="datenschutz.html">Datenschutz</a>
      <a href="datenschutz.html#lizenzen">Lizenzen und Quellen</a>
    </nav>
  </footer>`;
