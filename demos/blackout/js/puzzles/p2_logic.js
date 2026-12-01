/* =========================================================
   Sektor 2 · LOGIKFABRIK · Thema: Logikgatter (UND, ODER, NICHT, XOR)
   Schalter so setzen, dass die Lampen leuchten
   (und der Alarm aus bleibt). Symbole nach DIN EN 60617.
   ========================================================= */
(function (BO) {
  'use strict';

  var GW = 64; // Gatterbreite

  // Gattertypen
  var TYPES = {
    and:  { sym: '&',  neg: false, f: function (v) { return v.every(Boolean) ? 1 : 0; } },
    or:   { sym: '≥1', neg: false, f: function (v) { return v.some(Boolean) ? 1 : 0; } },
    not:  { sym: '1',  neg: true,  f: function (v) { return v[0] ? 0 : 1; } },
    xor:  { sym: '=1', neg: false, f: function (v) { return (v[0] ^ v[1]) ? 1 : 0; } }
  };
  var LEGEND = {
    and: ['UND (AND)', '1 nur, wenn <b>alle</b> Eingänge 1 sind.'],
    or:  ['ODER (OR)', '1, wenn <b>mindestens ein</b> Eingang 1 ist.'],
    not: ['NICHT (NOT)', 'Dreht das Signal um: 0 → 1, 1 → 0. Der Kreis bedeutet „Negation“.'],
    xor: ['EXKLUSIV-ODER (XOR)', '1, wenn <b>genau einer</b> der Eingänge 1 ist.']
  };

  // Schaltungen (Koordinaten in SVG-Einheiten)
  var CIRCUITS = [
    {
      name: 'Förderband', vb: [780, 330],
      inputs: [{ id: 'A', y: 100 }, { id: 'B', y: 230 }],
      gates: [
        { id: 'g1', t: 'not', x: 260, y: 230, in: ['B'] },
        { id: 'g2', t: 'and', x: 450, y: 165, in: ['A', 'g1'], mx: [426, 410] }
      ],
      outs: [{ id: 'L', label: 'MOTOR', x: 700, y: 165, src: 'g2', want: 1 }]
    },
    {
      name: 'Montageroboter', vb: [780, 390],
      inputs: [{ id: 'A', y: 70 }, { id: 'B', y: 160 }, { id: 'C', y: 250 }, { id: 'D', y: 340 }],
      gates: [
        { id: 'g1', t: 'xor', x: 240, y: 110, in: ['A', 'B'], mx: [200, 215] },
        { id: 'g3', t: 'or',  x: 240, y: 300, in: ['B', 'D'], mx: [215, 200] },
        { id: 'g2', t: 'and', x: 450, y: 150, in: ['g1', 'C'], mx: [426, 410] },
        { id: 'g4', t: 'not', x: 450, y: 300, in: ['g3'] }
      ],
      outs: [
        { id: 'L1', label: 'ARM', x: 700, y: 150, src: 'g2', want: 1 },
        { id: 'L2', label: 'GREIFER', x: 700, y: 300, src: 'g4', want: 1 }
      ]
    },
    {
      name: 'Hauptprozessor', vb: [780, 400],
      inputs: [{ id: 'A', y: 80 }, { id: 'B', y: 180 }, { id: 'C', y: 300 }],
      gates: [
        { id: 'g1', t: 'or',  x: 210, y: 100, in: ['A', 'B'], mx: [150, 175] },
        { id: 'g2', t: 'and', x: 210, y: 210, in: ['A', 'B'], mx: [150, 175] },
        { id: 'g3', t: 'not', x: 320, y: 210, in: ['g2'] },
        { id: 'g4', t: 'and', x: 450, y: 150, in: ['g1', 'g3'] },
        { id: 'g5', t: 'and', x: 590, y: 190, in: ['g4', 'C'], mx: [566, 556] },
        { id: 'g6', t: 'and', x: 450, y: 340, in: ['B', 'C'], mx: [175, 420] }
      ],
      outs: [
        { id: 'L', label: 'CPU', x: 720, y: 190, src: 'g5', want: 1 },
        { id: 'X', label: 'ALARM', x: 720, y: 340, src: 'g6', want: 0, alarm: true }
      ]
    }
  ];

  var root = null, ctx = null, sw = {}, locked = false, timers = [];

  BO.puzzles = BO.puzzles || {};
  BO.puzzles.s2 = {
    id: 's2',
    name: 'Logikfabrik',
    topic: 'Logikgatter',
    color: '#4dff9a',
    char: 'bool',
    fragment: '01001111',
    steps: 3,
    blurb: 'Hier werden Entscheidungen gefertigt: Milliarden winziger Logikgatter, die aus Nullen und Einsen neue Nullen und Einsen machen. Drei Maschinen stehen still.',

    intro: [
      { who: 'bool', text: 'Paket erkannt: *WAHR*. Fabrik in Betrieb: *FALSCH*. Ich bin Bool, Vorarbeiterin der Logikfabrik.' },
      { who: 'bool', text: 'Strom ist wieder da – danke an Watt. Aber durch den Blackout haben alle Schalter ihre Stellung vergessen.' },
      { who: 'bool', text: 'Jede Maschine besteht aus *Logikgattern*. Sie bekommen Signale – 0 oder 1 – und geben nach einer festen Regel ein neues Signal aus.' },
      { who: 'bool', text: 'Stell die Schalter links so ein, dass die Lampen rechts leuchten. Die Regeln der Gatter stehen in der Legende. Präzision: *WAHR* erforderlich.' }
    ],
    outro: [
      { who: 'bool', text: 'Alle drei Maschinen laufen. Effizienz: 100 %. Freude: ... ebenfalls *WAHR*.' },
      { who: 'bool', text: 'Ist dir aufgefallen, dass du beim Hauptprozessor ein XOR aus ODER, UND und NICHT gebaut hast? So entstehen aus einfachen Gattern ganze Computer.' },
      { who: 'bool', text: 'Hier ist mein Fragment: *01001111*. Nächste Station: das Krypto-Archiv. Viel Glück mit Krypta – sie ist ... misstrauisch.' }
    ],
    knowledge: {
      title: 'Logikgatter',
      html: '<p>Logikgatter sind die kleinsten Rechenbausteine eines Computers. <b>UND</b> liefert nur 1, wenn alle Eingänge 1 sind, <b>ODER</b> schon bei einem einzigen, <b>NICHT</b> kehrt um, und <b>XOR</b> liefert 1, wenn die Eingänge verschieden sind.</p><p>Kombiniert man sie, entstehen Addierer, Speicher und schließlich ganze Prozessoren – ein moderner Chip enthält Milliarden davon. Die Rechenregeln dahinter heißen <b>boolesche Algebra</b>, benannt nach George Boole (1815–1864).</p>'
    },

    task: function (step) {
      var c = CIRCUITS[step];
      var txt = ['Bring den <b>Motor</b> des Förderbands zum Laufen.',
        'Der Montageroboter braucht <b>beide</b> Lampen gleichzeitig: ARM und GREIFER.',
        'Starte die <b>CPU</b> – aber die <b>Alarmlampe</b> darf auf keinen Fall leuchten!'][step];
      return '<b>Maschine ' + (step + 1) + ': ' + c.name + '.</b> ' + txt + ' Klicke auf die Schalter A, B, … um sie umzulegen.';
    },
    hints: function (step) {
      return [
        [
          'Das <b>&amp;</b>-Gatter (UND) gibt nur 1 aus, wenn <b>beide</b> Eingänge 1 sind. Das Gatter mit der <b>1</b> und dem kleinen Kreis ist ein NICHT – es dreht das Signal um.',
          'Damit das UND-Gatter 1 liefert, muss A = 1 sein <b>und</b> hinter dem NICHT muss eine 1 ankommen. Welchen Wert braucht B dafür?',
          'A = <b>1</b>, B = <b>0</b>.'
        ],
        [
          'Arbeite rückwärts und fang bei der Lampe GREIFER an: Sie hängt an einem NICHT hinter einem ODER (≥1).',
          'GREIFER leuchtet nur, wenn das ODER 0 ausgibt – also müssen B und D beide 0 sein. Für ARM muss das XOR (=1) eine 1 liefern <b>und</b> C = 1 sein.',
          'A = <b>1</b>, B = <b>0</b>, C = <b>1</b>, D = <b>0</b>.'
        ],
        [
          'Die Alarmlampe hängt an einem UND aus <b>B</b> und <b>C</b>. Beide gleichzeitig auf 1 – das darf nicht passieren.',
          'Die drei Gatter links (≥1, &amp; und NICHT) bilden zusammen ein <b>XOR</b>: Es liefert 1, wenn <b>genau einer</b> von A und B an ist. Die CPU braucht außerdem C = 1 – dann muss B aber wegen des Alarms 0 sein.',
          'A = <b>1</b>, B = <b>0</b>, C = <b>1</b>.'
        ]
      ][step];
    },

    mount: function (el, c) {
      root = el; ctx = c; locked = false;
      sw = {};
      render();
    },
    unmount: function () { timers.forEach(clearTimeout); timers = []; root = null; }
  };

  function gateH(g) { return g.in.length > 1 ? 64 : 52; }
  function portY(g, k) { return g.in.length === 1 ? g.y : g.y - 16 + k * 32; }
  function outX(g) { return g.x + GW + (TYPES[g.t].neg ? 10 : 0); }

  function evaluate(c) {
    var v = {};
    c.inputs.forEach(function (i) { v[i.id] = sw[i.id] ? 1 : 0; });
    c.gates.forEach(function (g) { v[g.id] = TYPES[g.t].f(g.in.map(function (s) { return v[s]; })); });
    return v;
  }

  function srcPoint(c, id) {
    var inp = c.inputs.filter(function (i) { return i.id === id; })[0];
    if (inp) return [110, inp.y];
    var g = c.gates.filter(function (x) { return x.id === id; })[0];
    return [outX(g), g.y];
  }

  function wirePath(s, tx, ty, mx) {
    if (Math.abs(s[1] - ty) < 0.5) return 'M' + s[0] + ' ' + s[1] + ' H' + tx;
    var m = mx != null ? mx : tx - 24;
    return 'M' + s[0] + ' ' + s[1] + ' H' + m + ' V' + ty + ' H' + tx;
  }

  function render() {
    var step = ctx.step, c = CIRCUITS[step];
    var tabs = CIRCUITS.map(function (cc, i) { return '<span class="' + (i < step ? 'done' : i === step ? 'cur' : '') + '">' + (i + 1) + ' · ' + cc.name + '</span>'; }).join('');
    var used = {};
    c.gates.forEach(function (g) { used[g.t] = true; });
    var legend = Object.keys(LEGEND).filter(function (t) { return used[t]; }).map(function (t) {
      return '<div class="lg-item"><div class="lg-sym ' + (TYPES[t].neg ? 'neg' : '') + '">' + TYPES[t].sym + '</div><div><b>' + LEGEND[t][0] + '</b><br><span>' + LEGEND[t][1] + '</span></div></div>';
    }).join('');

    root.innerHTML =
      '<div class="pz-head"><h2 class="pz-title"><small>SEKTOR 2 · LOGIKGATTER</small>Maschine ' + (step + 1) + ': ' + c.name + '</h2>' +
      '<div class="circuit-tabs">' + tabs + '</div></div>' +
      '<div class="logic-wrap"><div><svg class="logic-svg" id="p2-svg" viewBox="0 0 ' + c.vb[0] + ' ' + c.vb[1] + '"></svg><div class="pz-msg" id="p2-msg"></div></div>' +
      '<div class="logic-legend"><div class="side-h" style="margin:0">Legende</div>' + legend +
      '<div class="lg-item"><div style="width:38px;text-align:center;color:#4dff9a;font-family:monospace">━━</div><div><span>Grüne Leitung = Signal <b>1</b>, graue Leitung = <b>0</b>.</span></div></div></div></div>';
    draw();
  }

  function draw() {
    var c = CIRCUITS[ctx.step], v = evaluate(c), svg = root.querySelector('#p2-svg');
    var h = '';
    // Leitungen
    c.gates.forEach(function (g) {
      g.in.forEach(function (s, k) {
        var sp = srcPoint(c, s);
        h += '<path class="wire ' + (v[s] ? 'on' : '') + '" d="' + wirePath(sp, g.x, portY(g, k), g.mx ? g.mx[k] : null) + '"/>';
      });
    });
    c.outs.forEach(function (o) {
      var sp = srcPoint(c, o.src);
      h += '<path class="wire ' + (v[o.src] ? 'on' : '') + '" d="' + wirePath(sp, o.x, o.y) + '"/>';
    });
    // Gatter
    c.gates.forEach(function (g) {
      var T = TYPES[g.t], H = gateH(g), on = v[g.id];
      h += '<g class="gate ' + (on ? 'on' : '') + '"><rect x="' + g.x + '" y="' + (g.y - H / 2) + '" width="' + GW + '" height="' + H + '" rx="4"/>' +
        '<text x="' + (g.x + GW / 2) + '" y="' + g.y + '">' + T.sym + '</text>' +
        (T.neg ? '<circle class="bub" cx="' + (g.x + GW + 5) + '" cy="' + g.y + '" r="5"/>' : '') + '</g>';
    });
    // Schalter
    c.inputs.forEach(function (i) {
      var on = !!sw[i.id];
      h += '<g class="sw ' + (on ? 'on' : '') + '" data-id="' + i.id + '" tabindex="0" role="switch" aria-checked="' + on + '">' +
        '<rect x="0" y="' + (i.y - 26) + '" width="116" height="52" fill="transparent"/>' +
        '<text x="18" y="' + i.y + '">' + i.id + '</text>' +
        '<rect class="base" x="38" y="' + (i.y - 16) + '" width="60" height="32" rx="16"/>' +
        '<circle cx="' + (on ? 82 : 54) + '" cy="' + i.y + '" r="11"/>' +
        '<text class="val" x="68" y="' + (i.y + 28) + '">' + (on ? 1 : 0) + '</text>' +
        '<path d="M98 ' + i.y + ' H110" stroke="' + (on ? '#4dff9a' : '#2a3550') + '" stroke-width="3"/></g>';
    });
    // Lampen
    c.outs.forEach(function (o) {
      var on = v[o.src];
      h += '<g class="lamp ' + (on ? 'on' : '') + (o.alarm ? ' alarm' : '') + '"><circle class="glass" cx="' + (o.x + 22) + '" cy="' + o.y + '" r="20"/>' +
        (o.alarm ? '<text x="' + (o.x + 22) + '" y="' + (o.y + 5) + '" style="font-size:16px;fill:' + (on ? '#fff' : '#ff4466') + '">!</text>' : '') +
        '<text x="' + (o.x + 22) + '" y="' + (o.y + 40) + '">' + o.label + (o.alarm ? '' : '') + '</text></g>';
    });
    svg.innerHTML = h;

    svg.querySelectorAll('.sw').forEach(function (g) {
      var fn = function () {
        if (locked) return;
        var id = g.getAttribute('data-id');
        sw[id] = !sw[id];
        ctx.sfx.toggle(sw[id]);
        draw();
        check();
      };
      g.addEventListener('click', fn);
      g.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fn(); } });
    });
  }

  function check() {
    var step = ctx.step, c = CIRCUITS[step], v = evaluate(c);
    var msg = root.querySelector('#p2-msg');
    var alarm = c.outs.some(function (o) { return o.alarm && v[o.src]; });
    var ok = c.outs.every(function (o) { return v[o.src] === o.want; });
    if (alarm) { ctx.sfx.error(); ctx.msg(msg, '⚠ ALARM! Diese Kombination ist verboten.', 'bad'); return; }
    if (ok) {
      locked = true;
      ctx.sfx.good();
      ctx.msg(msg, '✔ ' + c.name + ' läuft!', 'good');
      timers.push(setTimeout(function () {
        if (!root) return;
        if (step + 1 >= CIRCUITS.length) { ctx.solve(); return; }
        ctx.sfx.powerUp();
        ctx.setStep(step + 1);
        sw = {}; locked = false;
        render();
      }, 1400));
    } else {
      var lit = c.outs.filter(function (o) { return !o.alarm && v[o.src]; }).length;
      var need = c.outs.filter(function (o) { return !o.alarm; }).length;
      ctx.msg(msg, need > 1 ? lit + ' von ' + need + ' Lampen leuchten.' : 'Die Lampe ist noch aus.', 'info');
    }
  }
})(window.BO);
