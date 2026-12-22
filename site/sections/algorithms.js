import { html } from "../html.js";

export const algorithms = ({ algorithms: list }) => html`
  <section class="sorts" id="algorithmen" aria-labelledby="algorithmen-titel" data-sorts>
    <div class="sorts-panel">
      <div class="sorts-head">
        <h2 id="algorithmen-titel">Vier Wege, dieselben 32 Zahlen zu sortieren</h2>
        <p>Jede Linie ist eine Zahl, jeder Schritt nach rechts ein Vergleich. Scroll weiter, dann laufen alle vier gleichzeitig.</p>
        <div class="set" role="group" aria-label="Reihenfolge am Anfang">
          <button type="button" data-list="zufall">Zufällig</button><button type="button" data-list="fast">Fast sortiert</button><button type="button" data-list="umgekehrt">Rückwärts</button>
        </div>
      </div>
      <div class="plots">${list.map((a) => html`
        <figure data-sort="${a.id}">
          <figcaption><h3>${a.title}</h3> <span title="Aufwand im schlechtesten Fall">${a.cost}</span> <output></output></figcaption>
          <canvas aria-hidden="true"></canvas>
          <p>${a.text}</p>
        </figure>`)}
      </div>
    </div>
  </section>`;

export const typo = () => html`
  <section class="typo" id="tippfehler" aria-labelledby="tippfehler-titel" data-typo>
    <div>
      <h2 id="tippfehler-titel">Wie die Suche Tippfehler versteht</h2>
      <p>Sie zählt, wie viele Änderungen zwischen zwei Wörtern liegen. Jede Zelle ist das Minimum ihrer Nachbarn plus eins, wenn etwas geändert werden muss. Unten rechts steht das Ergebnis, grün ist der Weg dorthin.</p>
      <p>Bis zu einem Fehler zeigt die Suche oben den Treffer trotzdem.</p>
      <label for="wort">Vertipp dich</label>
      <input id="wort" type="text" value="javascirpt" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false">
      <p class="typo-result" role="status"></p>
    </div>
    <div class="matrix" tabindex="0" role="region" aria-label="Tabelle der Editierdistanz"><table></table></div>
  </section>`;
