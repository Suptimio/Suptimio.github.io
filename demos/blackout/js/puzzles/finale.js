/* =========================================================
   FINALE · KERNEL · Thema: ASCII-Code
   Die fünf Fragmente sind Bytes. Umrechnen (binär → dezimal)
   und in der ASCII-Tabelle nachschlagen → Anmeldewort.
   ========================================================= */
(function (BO) {
  'use strict';

  var WORD = 'LOGIN';
  var root = null, ctx = null, timers = [];

  BO.puzzles = BO.puzzles || {};
  BO.puzzles.fin = {
    id: 'fin',
    name: 'Kernel',
    topic: 'ASCII-Code',
    color: '#bfefff',
    char: 'kernel',
    fragment: null,
    steps: 1,
    blurb: 'Das Herz des Cyberspace. Von hier aus wird das gesamte Netz gestartet. Der KERNEL ist gesperrt und wartet auf sein Anmeldewort.',

    intro: [
      { who: 'kernel', text: 'NOTBETRIEB. ZUGRIFF NUR MIT ANMELDEWORT. FRAGMENTE ERKANNT: 5 VON 5.' },
      { who: 'aria', text: 'Du hast es bis hierher geschafft, Ping! Schau dir die Fragmente an – das sind *Bytes*, jeweils acht Bits.' },
      { who: 'aria', text: 'Der KERNEL spricht *ASCII*, einen uralten Code: Jeder Buchstabe hat eine feste Nummer. Die Tabelle dafür zeigt er dir an.' },
      { who: 'aria', text: 'Rechne jedes Byte in eine Dezimalzahl um – genau wie bei Watts Hebeln – und schlag den Buchstaben nach. Fünf Bytes, fünf Buchstaben.' }
    ],
    outro: [],
    knowledge: {
      title: 'ASCII – Buchstaben als Zahlen',
      html: '<p>Computer speichern auch Texte als Zahlen. Der <b>ASCII</b>-Code (1963) ordnet jedem Zeichen eine Zahl von 0 bis 127 zu: <b>A</b> = 65, <b>B</b> = 66 … <b>Z</b> = 90, kleine Buchstaben ab 97.</p><p>Heute verwendet man meist <b>Unicode</b> (z. B. UTF-8), das über 150.000 Zeichen kennt – von Umlauten über chinesische Schriftzeichen bis zu Emojis. Die ersten 128 Zeichen sind aber bis heute identisch mit ASCII.</p>'
    },

    task: function () {
      return 'Wandle die fünf <b>Neustart-Fragmente</b> (Binärzahlen) in Dezimalzahlen um, schlage die Buchstaben in der <b>ASCII-Tabelle</b> nach und gib das <b>Anmeldewort</b> ein.';
    },
    hints: function () {
      return [
        'Jedes Fragment ist ein Byte aus 8 Bits – die Stellen haben wie die Hebel im Energiekern die Werte 128, 64, 32, 16, 8, 4, 2, 1.',
        'Erstes Fragment: 01001100 = 64 + 8 + 4 = <b>76</b>. In der Tabelle steht 76 für <b>L</b>. Mach mit den anderen vier genauso weiter.',
        '76 = L, 79 = O, 71 = G, 73 = I, 78 = N. Das Anmeldewort lautet <b>LOGIN</b>.'
      ];
    },

    mount: function (el, c) { root = el; ctx = c; render(); },
    unmount: function () { timers.forEach(clearTimeout); timers = []; root = null; }
  };

  function render() {
    var ids = ['s1', 's2', 's3', 's4', 's5'];
    var frags = ids.map(function (id, i) {
      var P = BO.puzzles[id];
      return '<div class="fin-frag" style="--fc:' + P.color + '"><span class="fl">' + (i + 1) + ' · ' + P.name.toUpperCase() + '</span><span class="fb">' + P.fragment + '</span></div>';
    }).join('');
    var rows = '';
    for (var r = 0; r < 13; r++) {
      var a = String.fromCharCode(65 + r), b = String.fromCharCode(78 + r);
      rows += '<tr><td class="k">' + a + '</td><td class="d">' + (65 + r) + '</td><td class="k">' + b + '</td><td class="d">' + (78 + r) + '</td></tr>';
    }
    var inputs = '';
    for (var k = 0; k < WORD.length; k++) inputs += '<input maxlength="1" data-i="' + k + '" aria-label="Buchstabe ' + (k + 1) + '" autocomplete="off">';

    root.innerHTML =
      '<div class="pz-head"><h2 class="pz-title"><small>ZENTRUM · ASCII-CODE</small>KERNEL · Anmeldung</h2>' +
      '<div class="pz-status">Status: <b style="color:#ff4466">GESPERRT</b></div></div>' +
      '<div class="fin-grid">' +
      '<div><div class="side-h" style="margin:0 0 10px">Gesammelte Neustart-Fragmente</div><div class="fin-frags">' + frags + '</div></div>' +
      '<div class="term-box"><h4>KERNEL://ASCII-TABELLE (Großbuchstaben)</h4>' +
      '<table class="ascii"><tr><td class="k">Zeichen</td><td class="k">Dezimal</td><td class="k">Zeichen</td><td class="k">Dezimal</td></tr>' + rows + '</table></div>' +
      '</div>' +
      '<div class="login-row" id="fin-row">' + inputs + '</div>' +
      '<div style="text-align:center;margin-top:10px"><button class="btn big" id="fin-go" style="--c:#3de0ff">Anmelden</button></div>' +
      '<div class="pz-msg" id="fin-msg"></div>';

    var ins = root.querySelectorAll('.login-row input');
    ins.forEach(function (inp, k) {
      inp.addEventListener('input', function () {
        inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, '');
        if (inp.value) { ctx.sfx.type(); if (ins[k + 1]) ins[k + 1].focus(); }
      });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !inp.value && ins[k - 1]) ins[k - 1].focus();
        if (e.key === 'Enter') submit();
      });
    });
    root.querySelector('#fin-go').onclick = submit;
  }

  function submit() {
    var ins = root.querySelectorAll('.login-row input');
    var w = Array.prototype.map.call(ins, function (i) { return i.value; }).join('');
    var msg = root.querySelector('#fin-msg');
    if (w.length < WORD.length) { ctx.msg(msg, 'Das Anmeldewort hat ' + WORD.length + ' Buchstaben.', 'info'); return; }
    if (w === WORD) {
      ctx.sfx.success();
      ctx.msg(msg, '✔ ANMELDEWORT AKZEPTIERT', 'good');
      ins.forEach(function (i) { i.disabled = true; });
      timers.push(setTimeout(reboot, 1000));
    } else {
      ctx.sfx.error();
      BO.ui.shake(root.querySelector('#fin-row'));
      ctx.msg(msg, '✖ ANMELDUNG FEHLGESCHLAGEN', 'bad');
    }
  }

  function reboot() {
    if (!root) return;
    var lines = [
      '> login LOGIN', '> Anmeldung erfolgreich. Starte Neustart-Sequenz ...', '',
      '[ OK ] Energiekern ........... 3 Generatoren online',
      '[ OK ] Logikfabrik ........... Gatter synchronisiert',
      '[ OK ] Krypto-Archiv ......... Schlüssel geladen',
      '[ OK ] Router-Knoten ......... Routing-Tabellen neu berechnet',
      '[ OK ] Pixelviertel .......... 16.777.216 Farben verfügbar',
      '[ OK ] Bewohner .............. alle Daten stabil', '',
      '>>> NETZWERK ONLINE <<<'
    ];
    root.innerHTML = '<div class="pz-head"><h2 class="pz-title"><small>ZENTRUM</small>KERNEL · Neustart</h2></div><div class="reboot-log" id="fin-log"></div>';
    var log = root.querySelector('#fin-log');
    BO.sfx.boot();
    var i = 0;
    function next() {
      if (!root) return;
      if (i >= lines.length) {
        BO.bg.setPower(1);
        BO.ui.flash();
        BO.sfx.powerUp();
        timers.push(setTimeout(function () { BO.ui.say(BO.story.finaleOutro, function () { BO.finishGame(); }); }, 1400));
        return;
      }
      var d = document.createElement('div');
      var L = lines[i++];
      d.innerHTML = BO.ui.esc(L).replace('[ OK ]', '<span class="okk">[ OK ]</span>') || '&nbsp;';
      if (L.indexOf('ONLINE <<<') >= 0) d.style.cssText = 'font-size:26px;color:#fff;text-shadow:0 0 14px #3de0ff;margin-top:10px';
      log.appendChild(d);
      BO.sfx.type();
      BO.bg.setPower(0.79 + i / lines.length * 0.21);
      timers.push(setTimeout(next, L ? 420 : 200));
    }
    next();
  }
})(window.BO);
