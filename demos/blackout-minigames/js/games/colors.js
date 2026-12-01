/*
  Minigame 5: Pixelviertel – Farbcodes
  ====================================
  Leuchtschilder kennen nur ihren Hex-Farbcode, z. B. #FF8800.
  Die Regler für Rot, Grün und Blau zeigen Dezimalzahlen (0 bis 255).
  Man muss also umrechnen: FF = 255, 88 = 136, 00 = 0.
  Die Regler gehen in 17er-Schritten (0, 17, 34, ... 255),
  das sind genau die Werte 00, 11, 22, ... FF.
*/

var GAMES = GAMES || [];

GAMES.push({
  name: 'Pixelviertel',

  start: function (area, onSolved) {
    const SIGNS = [
      { name: 'CAFÉ CACHE', hexCode: '#00FFFF' },
      { name: 'BIT-BAR',    hexCode: '#FF8800' },
      { name: 'PIXELWERK',  hexCode: '#9933CC' }
    ];
    const STEP = 17;

    let signNumber = 0;
    let red = 0;
    let green = 0;
    let blue = 0;
    let waiting = false;

    const root = document.createElement('div');
    area.appendChild(root);

    // "#FF8800" → { red: 255, green: 136, blue: 0 }
    function hexToNumbers(hexCode) {
      return {
        red:   parseInt(hexCode.slice(1, 3), 16),
        green: parseInt(hexCode.slice(3, 5), 16),
        blue:  parseInt(hexCode.slice(5, 7), 16)
      };
    }

    function colorIsCorrect() {
      const target = hexToNumbers(SIGNS[signNumber].hexCode);
      return red === target.red && green === target.green && blue === target.blue;
    }

    function drawSlider(name, letter, value) {
      // Die Position des Schiebers in Prozent (0 bis 100)
      const percent = value / 255 * 100;
      return `
        <div class="slider-row">
          <span class="slider-letter">${letter}</span>
          <button class="button small" data-color="${name}" data-change="-1">−</button>
          <span class="slider-track"><span class="slider-knob" style="left: ${percent}%"></span></span>
          <button class="button small" data-color="${name}" data-change="1">+</button>
          <span class="slider-value">${value}</span>
        </div>
      `;
    }

    function render() {
      let signsHtml = '';
      SIGNS.forEach(function (sign, i) {
        let state = '';
        let code = '#??????';
        if (i <= signNumber) code = sign.hexCode;
        if (i < signNumber) state = 'done';
        if (i === signNumber) state = 'current';

        // Fertige Schilder leuchten in ihrer echten Farbe
        const style = state === 'done' ? `style="color: ${sign.hexCode}; border-color: ${sign.hexCode}"` : '';
        signsHtml += `
          <div class="sign ${state}" ${style}>
            <div class="sign-name">${sign.name}</div>
            <div class="sign-code">${code}</div>
          </div>
        `;
      });

      let message = 'Rechne den Hex-Code in Dezimalzahlen um und stelle die Regler ein.';
      if (colorIsCorrect()) {
        message = '✔ ' + SIGNS[signNumber].name + ' leuchtet wieder!';
      }

      root.innerHTML = `
        <div class="game-header">
          <div>
            <p class="kicker">SEKTOR 5 · FARBCODES</p>
            <h2 class="game-title">Lichtmischpult</h2>
          </div>
          <div class="small-label">Schild ${signNumber + 1} / ${SIGNS.length}</div>
        </div>

        <div class="signs">${signsHtml}</div>

        <div class="mixer">
          <div class="color-preview" style="background: rgb(${red}, ${green}, ${blue})"></div>
          <div class="sliders">
            ${drawSlider('red', 'R', red)}
            ${drawSlider('green', 'G', green)}
            ${drawSlider('blue', 'B', blue)}
          </div>
        </div>

        <p class="message">${message}</p>
      `;

      for (const button of root.querySelectorAll('[data-color]')) {
        button.addEventListener('click', function () {
          changeColor(button.dataset.color, Number(button.dataset.change));
        });
      }
    }

    function keepInRange(value) {
      return Math.max(0, Math.min(255, value));
    }

    function changeColor(colorName, direction) {
      if (waiting) return;

      if (colorName === 'red')   red   = keepInRange(red   + direction * STEP);
      if (colorName === 'green') green = keepInRange(green + direction * STEP);
      if (colorName === 'blue')  blue  = keepInRange(blue  + direction * STEP);

      render();
      checkResult();
    }

    function checkResult() {
      if (!colorIsCorrect()) return;

      waiting = true;
      setTimeout(function () {
        if (!root.isConnected) return;

        signNumber = signNumber + 1;
        if (signNumber === SIGNS.length) {
          onSolved();
          return;
        }
        red = 0;
        green = 0;
        blue = 0;
        waiting = false;
        render();
      }, 1500);
    }

    render();
  }
});
