/*
  Minigame 3: Krypto-Archiv – Caesar-Verschlüsselung
  ==================================================
  Eine Notiz ist verschlüsselt: Jeder Buchstabe wurde um 7 Stellen
  im Alphabet verschoben (aus D wird K, aus A wird H, ...).
  Die Häufigkeitsanalyse zeigt, welcher Buchstabe am häufigsten vorkommt.
  Mit der Chiffrierscheibe kann man den Text zurückübersetzen.
  Lösung: DAS PASSWORT IST GEHEIMNIS  →  Passwort: GEHEIMNIS
*/

var GAMES = GAMES || [];

GAMES.push({
  name: 'Krypto-Archiv',

  start: function (area, onSolved) {
    const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const SECRET_KEY = 7;
    const PLAIN_TEXT = 'DAS PASSWORT IST GEHEIMNIS';
    const ACCEPTED_PASSWORDS = ['GEHEIMNIS', 'GEHEIMNISS'];

    let diskShift = 0;   // wie weit die innere Scheibe gerade gedreht ist (0 bis 25)

    const root = document.createElement('div');
    area.appendChild(root);

    // Verschiebt jeden Buchstaben um "shift" Stellen. Leerzeichen bleiben.
    function shiftText(text, shift) {
      let result = '';
      for (const letter of text) {
        const position = ALPHABET.indexOf(letter);
        if (position === -1) {
          result = result + letter;
        } else {
          result = result + ALPHABET[(position + shift) % 26];
        }
      }
      return result;
    }

    const CIPHER_TEXT = shiftText(PLAIN_TEXT, SECRET_KEY);   // "KHZ WHZZDVYA PZA NLOLPTUPZ"

    // Wie oft kommt jeder Buchstabe in der verschlüsselten Notiz vor?
    function countLetters(text) {
      const counts = {};
      for (const letter of ALPHABET) {
        counts[letter] = 0;
      }
      for (const letter of text) {
        if (counts[letter] !== undefined) {
          counts[letter] = counts[letter] + 1;
        }
      }
      return counts;
    }

    // ---------- Chiffrierscheibe ----------
    // Außen: Klartext (fest). Innen: Geheimtext (drehbar).

    function drawDisk() {
      const stepAngle = 360 / 26;
      let outerLetters = '';
      let innerLetters = '';

      for (let i = 0; i < 26; i++) {
        const angle = i * stepAngle;
        outerLetters += `<text transform="rotate(${angle}) translate(0 -148)">${ALPHABET[i]}</text>`;
        innerLetters += `<text transform="rotate(${angle}) translate(0 -108)">${ALPHABET[i]}</text>`;
      }

      // Die innere Scheibe wird so gedreht, dass oben unter "A" der Buchstabe Nr. diskShift steht.
      const innerRotation = -diskShift * stepAngle;

      return `
        <svg class="disk" viewBox="-180 -180 360 360">
          <circle class="disk-outer" r="172" />
          <g class="disk-letters-outer">${outerLetters}</g>
          <g transform="rotate(${innerRotation})">
            <circle class="disk-inner" r="130" />
            <g class="disk-letters-inner">${innerLetters}</g>
          </g>
          <circle class="disk-center" r="88" />
          <rect class="disk-window" x="-14" y="-172" width="28" height="90" />
          <text class="disk-caption" y="-8">außen: Klartext</text>
          <text class="disk-caption" y="14">innen: Geheimtext</text>
        </svg>
      `;
    }

    // ---------- Häufigkeitsanalyse ----------

    function drawFrequencyBars() {
      const counts = countLetters(CIPHER_TEXT);
      const highest = Math.max(...Object.values(counts));
      let bars = '';

      for (const letter of ALPHABET) {
        const heightPercent = counts[letter] / highest * 80;
        bars += `
          <div class="bar">
            <span class="bar-count">${counts[letter] || ''}</span>
            <span class="bar-fill" style="height: ${heightPercent}%"></span>
            <span class="bar-letter">${letter}</span>
          </div>
        `;
      }
      return bars;
    }

    // ---------- Bildschirm ----------

    function render() {
      root.innerHTML = `
        <div class="game-header">
          <div>
            <p class="kicker">SEKTOR 3 · VERSCHLÜSSELUNG</p>
            <h2 class="game-title">Archivtür · Passwortschutz</h2>
          </div>
        </div>

        <div class="caesar-layout">
          <div class="disk-column">
            ${drawDisk()}
            <div class="disk-controls">
              <button class="button small" id="turn-left">◀</button>
              <span>Verschiebung <b>${diskShift}</b><br>
                <span class="small-label">A → ${ALPHABET[diskShift]}</span>
              </span>
              <button class="button small" id="turn-right">▶</button>
            </div>
          </div>

          <div>
            <div class="panel">
              <p class="small-label">VERSCHLÜSSELTE NOTIZ</p>
              <p class="cipher-text">${CIPHER_TEXT}</p>
            </div>

            <div class="panel">
              <p class="small-label">HÄUFIGKEITSANALYSE DER NOTIZ</p>
              <div class="bars">${drawFrequencyBars()}</div>
              <p class="small-label">Häufigste Buchstaben im Deutschen: <b>E N I S R A T</b>
                · In kurzen Texten kann die Reihenfolge abweichen.</p>
            </div>

            <div class="password-row">
              <input id="password-input" placeholder="PASSWORT" autocomplete="off" spellcheck="false">
              <button class="button" id="password-button">Entsperren</button>
            </div>
            <p class="message" id="caesar-message"></p>
          </div>
        </div>
      `;

      root.querySelector('#turn-left').addEventListener('click', function () {
        diskShift = (diskShift + 25) % 26;   // eins zurück
        render();
      });
      root.querySelector('#turn-right').addEventListener('click', function () {
        diskShift = (diskShift + 1) % 26;    // eins weiter
        render();
      });

      const input = root.querySelector('#password-input');
      root.querySelector('#password-button').addEventListener('click', checkPassword);
      input.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') checkPassword();
      });
    }

    function checkPassword() {
      const input = root.querySelector('#password-input');
      const message = root.querySelector('#caesar-message');

      // Großschreibung, Umlaute ersetzen, Leerzeichen weg
      const typed = input.value
        .toUpperCase()
        .replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE')
        .replace(/[^A-Z]/g, '');

      if (typed === '') return;

      if (ACCEPTED_PASSWORDS.includes(typed)) {
        message.textContent = '✔ ZUGRIFF GEWÄHRT';
        input.disabled = true;
        setTimeout(function () {
          if (root.isConnected) onSolved();
        }, 1200);
      } else {
        message.textContent = '✖ ZUGRIFF VERWEIGERT';
      }
    }

    render();
  }
});
