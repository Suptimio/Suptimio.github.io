/*
  Minigame 2: Logikfabrik – Logikgatter
  =====================================
  Links sind Schalter (A, B, C, D), rechts Lampen.
  Dazwischen sitzen Gatter:
    UND  (&)   1, wenn ALLE Eingänge 1 sind
    ODER (≥1)  1, wenn MINDESTENS EIN Eingang 1 ist
    NICHT (1o) dreht das Signal um
    XOR  (=1)  1, wenn GENAU EIN Eingang 1 ist
  Ziel: Schalter so setzen, dass alle Lampen leuchten
  und eine Alarmlampe (falls vorhanden) aus bleibt.
*/

var GAMES = GAMES || [];

GAMES.push({
  name: 'Logikfabrik',

  start: function (area, onSolved) {

    // ---------- Die Gattertypen ----------

    const GATE_TYPES = {
      and: { symbol: '&',  hasCircle: false },
      or:  { symbol: '≥1', hasCircle: false },
      not: { symbol: '1',  hasCircle: true  },
      xor: { symbol: '=1', hasCircle: false }
    };

    function computeGate(type, inputValues) {
      if (type === 'and') {
        return inputValues.every(function (v) { return v === 1; }) ? 1 : 0;
      }
      if (type === 'or') {
        return inputValues.some(function (v) { return v === 1; }) ? 1 : 0;
      }
      if (type === 'not') {
        return inputValues[0] === 1 ? 0 : 1;
      }
      if (type === 'xor') {
        return inputValues[0] !== inputValues[1] ? 1 : 0;
      }
    }

    // ---------- Die drei Maschinen ----------
    // Alle Positionen sind Koordinaten im SVG-Bild.
    // "from" = woher ein Gatter seine Eingänge bekommt.
    // "bendX" = an welcher x-Position die Leitung abknickt (optional).

    const MACHINES = [
      {
        name: 'Förderband',
        task: 'Bring den Motor zum Laufen.',
        size: [780, 330],
        switches: [
          { id: 'A', y: 100 },
          { id: 'B', y: 230 }
        ],
        gates: [
          { id: 'g1', type: 'not', x: 260, y: 230, from: ['B'] },
          { id: 'g2', type: 'and', x: 450, y: 165, from: ['A', 'g1'], bendX: [426, 410] }
        ],
        lamps: [
          { label: 'MOTOR', x: 700, y: 165, from: 'g2', mustBe: 1 }
        ]
      },
      {
        name: 'Montageroboter',
        task: 'Beide Lampen müssen gleichzeitig leuchten.',
        size: [780, 390],
        switches: [
          { id: 'A', y: 70 },
          { id: 'B', y: 160 },
          { id: 'C', y: 250 },
          { id: 'D', y: 340 }
        ],
        gates: [
          { id: 'g1', type: 'xor', x: 240, y: 110, from: ['A', 'B'], bendX: [200, 215] },
          { id: 'g3', type: 'or',  x: 240, y: 300, from: ['B', 'D'], bendX: [215, 200] },
          { id: 'g2', type: 'and', x: 450, y: 150, from: ['g1', 'C'], bendX: [426, 410] },
          { id: 'g4', type: 'not', x: 450, y: 300, from: ['g3'] }
        ],
        lamps: [
          { label: 'ARM',     x: 700, y: 150, from: 'g2', mustBe: 1 },
          { label: 'GREIFER', x: 700, y: 300, from: 'g4', mustBe: 1 }
        ]
      },
      {
        name: 'Hauptprozessor',
        task: 'Starte die CPU – aber der Alarm darf nicht angehen.',
        size: [780, 400],
        switches: [
          { id: 'A', y: 80 },
          { id: 'B', y: 180 },
          { id: 'C', y: 300 }
        ],
        gates: [
          { id: 'g1', type: 'or',  x: 210, y: 100, from: ['A', 'B'], bendX: [150, 175] },
          { id: 'g2', type: 'and', x: 210, y: 210, from: ['A', 'B'], bendX: [150, 175] },
          { id: 'g3', type: 'not', x: 320, y: 210, from: ['g2'] },
          { id: 'g4', type: 'and', x: 450, y: 150, from: ['g1', 'g3'] },
          { id: 'g5', type: 'and', x: 590, y: 190, from: ['g4', 'C'], bendX: [566, 556] },
          { id: 'g6', type: 'and', x: 450, y: 340, from: ['B', 'C'], bendX: [175, 420] }
        ],
        lamps: [
          { label: 'CPU',   x: 720, y: 190, from: 'g5', mustBe: 1 },
          { label: 'ALARM', x: 720, y: 340, from: 'g6', mustBe: 0, isAlarm: true }
        ]
      }
    ];

    // ---------- Zustand ----------

    let machineNumber = 0;          // 0, 1 oder 2
    let switchIsOn = {};            // z. B. { A: true, B: false }
    let waiting = false;

    const root = document.createElement('div');
    area.appendChild(root);

    // ---------- Rechnen ----------

    // Liefert für jeden Schalter und jedes Gatter den Wert 0 oder 1.
    function computeAllValues(machine) {
      const values = {};
      for (const sw of machine.switches) {
        values[sw.id] = switchIsOn[sw.id] ? 1 : 0;
      }
      // Die Gatter sind so sortiert, dass ihre Eingänge schon berechnet sind.
      for (const gate of machine.gates) {
        const inputValues = gate.from.map(function (source) { return values[source]; });
        values[gate.id] = computeGate(gate.type, inputValues);
      }
      return values;
    }

    // ---------- Zeichnen (SVG) ----------

    const GATE_WIDTH = 64;
    const SWITCH_RIGHT_EDGE = 110;

    function gateHeight(gate) {
      return gate.from.length > 1 ? 64 : 52;
    }

    // y-Position des k-ten Eingangs eines Gatters
    function gateInputY(gate, k) {
      if (gate.from.length === 1) return gate.y;
      return gate.y - 16 + k * 32;
    }

    // Wo eine Leitung beginnt (rechter Rand von Schalter oder Gatter)
    function startPoint(machine, sourceId) {
      const sw = machine.switches.find(function (s) { return s.id === sourceId; });
      if (sw) return { x: SWITCH_RIGHT_EDGE, y: sw.y };

      const gate = machine.gates.find(function (g) { return g.id === sourceId; });
      const extra = GATE_TYPES[gate.type].hasCircle ? 10 : 0;
      return { x: gate.x + GATE_WIDTH + extra, y: gate.y };
    }

    // Leitung: waagerecht, dann senkrecht, dann waagerecht
    function wirePath(start, endX, endY, bendX) {
      if (start.y === endY) {
        return `M ${start.x} ${start.y} H ${endX}`;
      }
      const bend = bendX !== undefined ? bendX : endX - 24;
      return `M ${start.x} ${start.y} H ${bend} V ${endY} H ${endX}`;
    }

    function drawWire(path, isOn) {
      return `<path class="wire ${isOn ? 'on' : ''}" d="${path}" />`;
    }

    function drawMachine(machine, values) {
      let svg = '';

      // 1. Leitungen zu den Gattern
      for (const gate of machine.gates) {
        gate.from.forEach(function (source, k) {
          const start = startPoint(machine, source);
          const bend = gate.bendX ? gate.bendX[k] : undefined;
          svg += drawWire(wirePath(start, gate.x, gateInputY(gate, k), bend), values[source] === 1);
        });
      }

      // 2. Leitungen zu den Lampen
      for (const lamp of machine.lamps) {
        const start = startPoint(machine, lamp.from);
        svg += drawWire(wirePath(start, lamp.x, lamp.y), values[lamp.from] === 1);
      }

      // 3. Gatter
      for (const gate of machine.gates) {
        const type = GATE_TYPES[gate.type];
        const height = gateHeight(gate);
        svg += `
          <g class="gate ${values[gate.id] === 1 ? 'on' : ''}">
            <rect x="${gate.x}" y="${gate.y - height / 2}" width="${GATE_WIDTH}" height="${height}" rx="4" />
            <text x="${gate.x + GATE_WIDTH / 2}" y="${gate.y}">${type.symbol}</text>
            ${type.hasCircle ? `<circle cx="${gate.x + GATE_WIDTH + 5}" cy="${gate.y}" r="5" />` : ''}
          </g>
        `;
      }

      // 4. Schalter (anklickbar)
      for (const sw of machine.switches) {
        const on = switchIsOn[sw.id] === true;
        svg += `
          <g class="switch ${on ? 'on' : ''}" data-id="${sw.id}">
            <rect class="switch-hitbox" x="0" y="${sw.y - 26}" width="116" height="52" />
            <text class="switch-name" x="18" y="${sw.y}">${sw.id}</text>
            <rect class="switch-body" x="38" y="${sw.y - 16}" width="60" height="32" rx="16" />
            <circle class="switch-knob" cx="${on ? 82 : 54}" cy="${sw.y}" r="11" />
            <text class="switch-value" x="68" y="${sw.y + 28}">${on ? 1 : 0}</text>
            <path class="wire ${on ? 'on' : ''}" d="M 98 ${sw.y} H ${SWITCH_RIGHT_EDGE}" />
          </g>
        `;
      }

      // 5. Lampen
      for (const lamp of machine.lamps) {
        const on = values[lamp.from] === 1;
        svg += `
          <g class="lamp ${on ? 'on' : ''}">
            <circle cx="${lamp.x + 22}" cy="${lamp.y}" r="20" />
            ${lamp.isAlarm ? `<text class="lamp-alarm-sign" x="${lamp.x + 22}" y="${lamp.y}">!</text>` : ''}
            <text class="lamp-label" x="${lamp.x + 22}" y="${lamp.y + 40}">${lamp.label}</text>
          </g>
        `;
      }

      return svg;
    }

    // ---------- Bildschirm ----------

    function messageText(machine, values) {
      const alarmIsOn = machine.lamps.some(function (lamp) {
        return lamp.isAlarm && values[lamp.from] === 1;
      });
      if (alarmIsOn) {
        return '✖ ALARM! Diese Kombination ist verboten.';
      }
      if (isSolved(machine, values)) {
        return '✔ ' + machine.name + ' läuft!';
      }
      return machine.task;
    }

    function isSolved(machine, values) {
      return machine.lamps.every(function (lamp) {
        return values[lamp.from] === lamp.mustBe;
      });
    }

    function render() {
      const machine = MACHINES[machineNumber];
      const values = computeAllValues(machine);

      let tabsHtml = '';
      MACHINES.forEach(function (m, i) {
        let state = '';
        if (i < machineNumber) state = 'done';
        if (i === machineNumber) state = 'current';
        tabsHtml += `<span class="tab ${state}">${i + 1} · ${m.name}</span>`;
      });

      root.innerHTML = `
        <div class="game-header">
          <div>
            <p class="kicker">SEKTOR 2 · LOGIKGATTER</p>
            <h2 class="game-title">Maschine ${machineNumber + 1}: ${machine.name}</h2>
          </div>
          <div class="tabs">${tabsHtml}</div>
        </div>

        <div class="logic-layout">
          <svg class="circuit" viewBox="0 0 ${machine.size[0]} ${machine.size[1]}">
            ${drawMachine(machine, values)}
          </svg>

          <div class="legend">
            <p class="small-label">LEGENDE</p>
            <p><b>&amp;</b> UND – 1, wenn alle Eingänge 1 sind</p>
            <p><b>≥1</b> ODER – 1, wenn mindestens einer 1 ist</p>
            <p><b>1o</b> NICHT – dreht das Signal um</p>
            <p><b>=1</b> XOR – 1, wenn genau einer 1 ist</p>
            <p>Helle Leitung = 1, dunkle Leitung = 0</p>
          </div>
        </div>

        <p class="message">${messageText(machine, values)}</p>
      `;

      // Klick auf einen Schalter
      for (const sw of root.querySelectorAll('.switch')) {
        sw.addEventListener('click', function () {
          if (waiting) return;
          const id = sw.dataset.id;
          switchIsOn[id] = !switchIsOn[id];
          render();
          checkResult();
        });
      }
    }

    function checkResult() {
      const machine = MACHINES[machineNumber];
      if (!isSolved(machine, computeAllValues(machine))) return;

      waiting = true;
      setTimeout(function () {
        if (!root.isConnected) return;

        machineNumber = machineNumber + 1;
        if (machineNumber === MACHINES.length) {
          onSolved();
          return;
        }
        switchIsOn = {};
        waiting = false;
        render();
      }, 1400);
    }

    render();
  }
});
