/*
  Minigame 4: Router-Knoten – kürzester Weg
  ==========================================
  Ein Datenpaket soll vom Start (S) zum Ziel (Z).
  Jede Leitung hat eine Verzögerung in Millisekunden (ms).
  Man klickt Knoten nacheinander an. Gewonnen hat man,
  wenn die Summe der ms so klein wie möglich ist.

  Runde 1: schnellster Weg = 15 ms (S → A → D → G → Z)
  Runde 2: Knoten D ist ausgefallen, schnellster Weg = 16 ms
           (S → A → C → F → Z  oder  S → B → E → G → Z)
*/

var GAMES = GAMES || [];

GAMES.push({
  name: 'Router-Knoten',

  start: function (area, onSolved) {

    const NODES = {
      S: { x: 70,  y: 230, label: 'Start' },
      A: { x: 220, y: 110, label: 'Modem' },
      B: { x: 220, y: 350, label: 'Switch' },
      C: { x: 400, y: 60,  label: 'Satellit' },
      D: { x: 400, y: 230, label: 'Glasfaser' },
      E: { x: 400, y: 400, label: 'Funkmast' },
      F: { x: 590, y: 120, label: 'Seekabel' },
      G: { x: 590, y: 340, label: 'Rechenzentrum' },
      Z: { x: 750, y: 230, label: 'Ziel' }
    };

    // [von, nach, Verzögerung in ms]
    const CABLES = [
      ['S', 'A', 4], ['S', 'B', 2],
      ['A', 'C', 5], ['A', 'D', 3],
      ['B', 'D', 6], ['B', 'E', 3],
      ['C', 'F', 4],
      ['D', 'F', 7], ['D', 'G', 2],
      ['E', 'G', 5],
      ['F', 'Z', 3], ['G', 'Z', 6]
    ];

    const ROUNDS = [
      { brokenNode: null, fastestTime: 15, title: 'Testpaket 1 · Normalbetrieb' },
      { brokenNode: 'D',  fastestTime: 16, title: 'Testpaket 2 · Glasfaser ausgefallen!' }
    ];

    let roundNumber = 0;
    let path = ['S'];          // bisher angeklickte Knoten
    let message = 'Klicke den nächsten Knoten an (gestrichelt umrandet).';
    let waiting = false;

    const root = document.createElement('div');
    area.appendChild(root);

    // ---------- Hilfsfunktionen ----------

    function isBroken(node) {
      return ROUNDS[roundNumber].brokenNode === node;
    }

    // Verzögerung zwischen zwei Knoten, oder null, wenn es keine Leitung gibt
    function cableTime(a, b) {
      for (const [from, to, ms] of CABLES) {
        if ((from === a && to === b) || (from === b && to === a)) {
          return ms;
        }
      }
      return null;
    }

    function lastNode() {
      return path[path.length - 1];
    }

    function totalTime() {
      let sum = 0;
      for (let i = 1; i < path.length; i++) {
        sum = sum + cableTime(path[i - 1], path[i]);
      }
      return sum;
    }

    function cableIsInPath(a, b) {
      for (let i = 1; i < path.length; i++) {
        if ((path[i - 1] === a && path[i] === b) || (path[i - 1] === b && path[i] === a)) {
          return true;
        }
      }
      return false;
    }

    // Kann dieser Knoten als Nächstes angeklickt werden?
    function canGoTo(node) {
      if (lastNode() === 'Z') return false;
      if (path.includes(node)) return false;
      if (isBroken(node)) return false;
      return cableTime(lastNode(), node) !== null;
    }

    // ---------- Zeichnen ----------

    function drawNetwork() {
      let svg = '';

      // Leitungen mit ms-Beschriftung
      for (const [from, to, ms] of CABLES) {
        const a = NODES[from];
        const b = NODES[to];
        let state = '';
        if (isBroken(from) || isBroken(to)) state = 'broken';
        else if (cableIsInPath(from, to)) state = 'chosen';

        const middleX = (a.x + b.x) / 2;
        const middleY = (a.y + b.y) / 2;
        svg += `
          <g class="cable ${state}">
            <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" />
            <rect x="${middleX - 22}" y="${middleY - 12}" width="44" height="24" rx="12" />
            <text x="${middleX}" y="${middleY}">${ms} ms</text>
          </g>
        `;
      }

      // Knoten
      for (const name of Object.keys(NODES)) {
        const node = NODES[name];
        let state = '';
        if (isBroken(name)) state = 'broken';
        else if (path.includes(name)) state = 'chosen';
        else if (canGoTo(name)) state = 'reachable';

        const radius = (name === 'S' || name === 'Z') ? 30 : 25;
        svg += `
          <g class="node ${state}" data-name="${name}">
            <circle cx="${node.x}" cy="${node.y}" r="${radius}" />
            <text class="node-name" x="${node.x}" y="${node.y}">${name}</text>
            <text class="node-label" x="${node.x}" y="${node.y + radius + 16}">${node.label}${isBroken(name) ? ' ✖' : ''}</text>
          </g>
        `;
      }
      return svg;
    }

    function render() {
      const routeText = path.map(function (name) { return NODES[name].label; }).join(' → ');

      root.innerHTML = `
        <div class="game-header">
          <div>
            <p class="kicker">SEKTOR 4 · NETZWERKE</p>
            <h2 class="game-title">${ROUNDS[roundNumber].title}</h2>
          </div>
          <div class="small-label">Paket ${roundNumber + 1} / ${ROUNDS.length}</div>
        </div>

        <div class="routing-layout">
          <svg class="network" viewBox="0 0 820 460">${drawNetwork()}</svg>

          <div>
            <div class="panel">
              <p class="small-label">GEWÄHLTE ROUTE</p>
              <p>${routeText}</p>
            </div>
            <div class="panel">
              <p class="small-label">GESAMTVERZÖGERUNG</p>
              <p class="total-time">${totalTime()} ms</p>
            </div>
            <button class="button wide" id="send-button" ${lastNode() === 'Z' ? '' : 'disabled'}>Paket senden ▸</button>
            <button class="button wide small" id="reset-button">Route zurücksetzen</button>
          </div>
        </div>

        <p class="message">${message}</p>
      `;

      for (const nodeElement of root.querySelectorAll('.node')) {
        nodeElement.addEventListener('click', function () {
          clickNode(nodeElement.dataset.name);
        });
      }
      root.querySelector('#send-button').addEventListener('click', sendPacket);
      root.querySelector('#reset-button').addEventListener('click', function () {
        if (waiting) return;
        path = ['S'];
        message = 'Route zurückgesetzt.';
        render();
      });
    }

    // ---------- Aktionen ----------

    function clickNode(name) {
      if (waiting) return;

      // Klick auf den letzten Knoten = einen Schritt zurück
      if (name === lastNode() && path.length > 1) {
        path.pop();
        message = 'Einen Schritt zurück.';
      } else if (isBroken(name)) {
        message = '✖ Dieser Knoten ist ausgefallen!';
      } else if (canGoTo(name)) {
        path.push(name);
        message = lastNode() === 'Z' ? 'Ziel erreicht. Jetzt Paket senden!' : 'Weiter zum nächsten Knoten.';
      } else {
        message = '✖ Von hier gibt es keine Leitung dorthin.';
      }
      render();
    }

    function sendPacket() {
      if (waiting || lastNode() !== 'Z') return;

      const time = totalTime();
      const fastest = ROUNDS[roundNumber].fastestTime;

      if (time > fastest) {
        message = '✖ Angekommen nach ' + time + ' ms. Zu langsam – es gibt einen schnelleren Weg!';
        render();
        return;
      }

      message = '✔ Angekommen in ' + time + ' ms – das ist der schnellste Weg!';
      waiting = true;
      render();

      setTimeout(function () {
        if (!root.isConnected) return;

        roundNumber = roundNumber + 1;
        if (roundNumber === ROUNDS.length) {
          onSolved();
          return;
        }
        path = ['S'];
        message = '✖ Der Glasfaser-Knoten ist ausgefallen! Finde den neuen schnellsten Weg.';
        waiting = false;
        render();
      }, 1500);
    }

    render();
  }
});
