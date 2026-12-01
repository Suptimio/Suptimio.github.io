/*
  Minigame 1: Energiekern – Binärzahlen
  =====================================
  Es gibt 8 Hebel mit den Werten 128, 64, 32, 16, 8, 4, 2, 1.
  Ein Hebel ist an (1) oder aus (0).
  Die Energie ist die Summe aller eingeschalteten Hebel.
  Drei Generatoren brauchen nacheinander genau 9, 42 und 76.
*/

var GAMES = GAMES || [];

GAMES.push({
  name: 'Energiekern',

  start: function (area, onSolved) {
    const targets = [9, 42, 76];
    const leverValues = [128, 64, 32, 16, 8, 4, 2, 1];
    const generatorNames = ['Generator I', 'Generator II', 'Generator III'];

    let round = 0;                                   // welcher Generator gerade dran ist
    let leverIsOn = [false, false, false, false, false, false, false, false];
    let waiting = false;                             // kurze Pause nach einem richtigen Ergebnis

    const root = document.createElement('div');
    area.appendChild(root);

    function currentEnergy() {
      let sum = 0;
      for (let i = 0; i < leverValues.length; i++) {
        if (leverIsOn[i]) {
          sum = sum + leverValues[i];
        }
      }
      return sum;
    }

    function bitPattern() {
      let pattern = '';
      for (const on of leverIsOn) {
        pattern = pattern + (on ? '1' : '0');
      }
      return pattern;
    }

    function messageText() {
      const energy = currentEnergy();
      const target = targets[round];

      if (energy === target) {
        return '✔ Exakt ' + target + '! Der Generator springt an.';
      }
      if (energy > target) {
        return '✖ Überlastung! ' + energy + ' ist ' + (energy - target) + ' zu viel.';
      }
      if (energy === 0) {
        return 'Alle Hebel aus. Benötigt: ' + target;
      }
      return 'Noch ' + (target - energy) + ' bis zum Ziel.';
    }

    function render() {
      // Generatoren oben
      let generatorsHtml = '';
      for (let i = 0; i < targets.length; i++) {
        let state = 'waiting';
        let label = 'WARTET';
        let shownTarget = '??';

        if (i < round) {
          state = 'done';
          label = '✔ LÄUFT';
          shownTarget = targets[i];
        } else if (i === round) {
          state = 'current';
          label = 'BENÖTIGT';
          shownTarget = targets[i];
        }

        generatorsHtml += `
          <div class="generator ${state}">
            <div class="small-label">${generatorNames[i]}</div>
            <div class="generator-number">${shownTarget}</div>
            <div class="small-label">${label}</div>
          </div>
        `;
      }

      // Die 8 Hebel
      let leversHtml = '';
      for (let i = 0; i < leverValues.length; i++) {
        leversHtml += `
          <button class="lever ${leverIsOn[i] ? 'on' : ''}" data-index="${i}">
            <span class="lever-value">${leverValues[i]}</span>
            <span class="lever-slot"><span class="lever-knob"></span></span>
            <span class="lever-bit">${leverIsOn[i] ? 1 : 0}</span>
          </button>
        `;
      }

      root.innerHTML = `
        <div class="game-header">
          <div>
            <p class="kicker">SEKTOR 1 · BINÄRZAHLEN</p>
            <h2 class="game-title">Generatorsteuerung</h2>
          </div>
          <div class="small-label">Bitmuster: <b>${bitPattern()}</b></div>
        </div>

        <div class="generators">${generatorsHtml}</div>

        <div class="energy">
          <span class="small-label">AKTUELLE ENERGIE</span>
          <span class="energy-number">${currentEnergy()}</span>
        </div>

        <div class="levers">${leversHtml}</div>

        <p class="message">${messageText()}</p>
      `;

      // Klick auf einen Hebel
      for (const lever of root.querySelectorAll('.lever')) {
        lever.addEventListener('click', function () {
          if (waiting) return;
          const index = Number(lever.dataset.index);
          leverIsOn[index] = !leverIsOn[index];
          render();
          checkResult();
        });
      }
    }

    function checkResult() {
      if (currentEnergy() !== targets[round]) return;

      waiting = true;
      setTimeout(function () {
        if (!root.isConnected) return;  // Spiel wurde inzwischen verlassen

        round = round + 1;
        if (round === targets.length) {
          onSolved();
          return;
        }
        leverIsOn = [false, false, false, false, false, false, false, false];
        waiting = false;
        render();
      }, 1200);
    }

    render();
  }
});
