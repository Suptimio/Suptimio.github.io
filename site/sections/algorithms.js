import { html } from "../html.js";

export const algorithms = ({ projects, skills }) => {
  const known = projects.map((p) => p.id);
  const cables = skills.flatMap((s) => s.items)
    .map(({ name, in: used = [] }) => ({ name, used: used.filter((id) => known.includes(id)) }))
    .filter(({ used }) => used.length);
  return html`
  <section class="algorithms" id="algorithmen" aria-labelledby="algorithmen-titel">
    <h2 id="algorithmen-titel">Algorithmen, die hier etwas zu tun haben</h2>
    <p class="lead">Ich zeige nur, was diese Seite selbst benutzt. Einer entwirrt gleich die Kabel, einer verzeiht dir Tippfehler in der Suche, und ein dritter hat oben die Zeitachse gepackt.</p>

    <div class="cables" data-cables>
      <div class="cables-head">
        <div>
          <h3>Was steckt in welchem Projekt?</h3>
          <p>Jedes Kabel ist eine Antwort, ungeordnet ist es aber Kabelsalat. Deshalb rückt jede Kenntnis auf die mittlere Höhe ihrer Projekte. Dann tauschen zwei Projekte die Plätze, und der Tausch bleibt nur, wenn sich danach weniger Kabel kreuzen.</p>
        </div>
        <p class="count"><b></b> Kreuzungen</p>
        <div class="set" role="group" aria-label="Kabel">
          <button type="button">Verheddern</button><button type="button">Schritt</button><button type="button">Entwirren</button>
        </div>
      </div>
      <div class="loom">
        <ul>${cables.map((c) => html`<li><button type="button" data-in="${c.used.join(" ")}" aria-pressed="false">${c.name}</button></li>`)}</ul>
        <svg aria-hidden="true"></svg>
        <ul>${projects.map((p) => html`<li><a href="#${p.id}" data-id="${p.id}">${p.title}</a></li>`)}</ul>
      </div>
      <p class="cables-note" role="status"></p>
    </div>

    <div class="typo" id="tippfehler" data-typo>
      <div>
        <h3>Wie viele Fehler liegen zwischen zwei Wörtern?</h3>
        <p>Das muss die Suche wissen, damit sie dich trotz Vertippen versteht. Sie sucht den kürzesten Weg vom einen Wort zum anderen. Bei einem Fehler zeigt sie den Treffer trotzdem.</p>
        <label for="wort">Vertipp dich</label>
        <input id="wort" type="text" value="javascirpt" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false">
        <p class="typo-result" role="status"></p>
      </div>
      <div>
        <svg class="letters" aria-hidden="true"></svg>
        <details>
          <summary>So rechnet sie das aus</summary>
          <p>Jede Zelle ist die kleinste Zahl Fehler bis zu dieser Stelle. Sie ergibt sich aus den Zellen links, darüber und schräg davor. Unten rechts steht das Ergebnis, grün ist der Weg dorthin.</p>
          <div class="matrix" tabindex="0" role="region" aria-label="Tabelle der Editierdistanz"><table></table></div>
        </details>
      </div>
    </div>
  </section>`;
};
