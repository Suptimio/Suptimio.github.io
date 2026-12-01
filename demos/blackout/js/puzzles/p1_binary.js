/* =========================================================
   Sektor 1 · ENERGIEKERN · Thema: Binärzahlen
   Acht Hebel mit den Wertigkeiten 128 … 1. Jeder Generator
   braucht exakt eine bestimmte Energiemenge.
   ========================================================= */
(function (BO) {
  'use strict';

  var TARGETS = [9, 42, 76];
  var VALUES = [128, 64, 32, 16, 8, 4, 2, 1];

  function bin(n) { return ('00000000' + n.toString(2)).slice(-8); }
  function decompose(n) { return VALUES.filter(function (v) { return n & v; }); }

  var bits = [0, 0, 0, 0, 0, 0, 0, 0];
  var locked = false, root = null, ctx = null, timers = [];

  BO.puzzles = BO.puzzles || {};
  BO.puzzles.s1 = {
    id: 's1',
    name: 'Energiekern',
    topic: 'Binärzahlen',
    color: '#ffd84d',
    char: 'watt',
    fragment: '01001100',
    steps: 3,
    blurb: 'Das Kraftwerk des Cyberspace. Drei Generatoren sind ausgefallen und müssen mit exakt der richtigen Energiemenge wieder angeworfen werden.',

    intro: [
      { who: 'watt', text: 'Ein Paket! Ein echtes, bewegliches Paket! Ich bin *Watt*, Meister des Energiekerns.' },
      { who: 'watt', text: 'Seit dem Blackout stehen meine drei Generatoren still. Um sie zu starten, braucht jeder eine *exakte* Energiemenge. Zu wenig – nichts passiert. Zu viel – Überlastung!' },
      { who: 'watt', text: 'Die Energie regelst du mit diesen acht uralten Hebeln. Jeder Hebel ist *doppelt so stark* wie sein rechter Nachbar.' },
      { who: 'watt', text: 'Ein Hebel ist entweder aus (0) oder an (1). So rechnen wir Daten seit jeher: im *Binärsystem*. Zeig mal, was du kannst!' }
    ],
    outro: [
      { who: 'watt', text: 'Hörst du das Summen? Alle drei Generatoren laufen! Der Energiekern lebt!' },
      { who: 'watt', text: 'Das Hebelmuster vom letzten Generator war übrigens kein Zufall: *01001100*. Das ist ein uraltes Kennzeichen des KERNELs.' },
      { who: 'watt', text: 'Nimm es als *Fragment* mit. Der KERNEL wird wissen, was es bedeutet. Und jetzt ab zur Logikfabrik – die hat endlich wieder Strom!' }
    ],
    knowledge: {
      title: 'Das Binärsystem',
      html: '<p>Computer kennen nur zwei Zustände: Strom an (1) oder aus (0). Eine einzelne Stelle heißt <b>Bit</b>, acht Bits ergeben ein <b>Byte</b>. Jede Stelle hat einen Wert, der von rechts nach links immer verdoppelt wird: 1, 2, 4, 8, 16, 32, 64, 128.</p><p>Beispiel: <b>01001100</b> = 64 + 8 + 4 = <b>76</b>. Mit einem Byte lassen sich die Zahlen 0 bis 255 darstellen – also 256 verschiedene Werte.</p>'
    },

    task: function (step) {
      return 'Bringe <b>Generator ' + ['I', 'II', 'III'][step] + '</b> auf genau <b>' + TARGETS[step] + ' Energieeinheiten</b>. Klicke die Hebel an, um sie ein- oder auszuschalten. Die Zahl über jedem Hebel ist seine Stärke.';
    },
    hints: function (step) {
      var t = TARGETS[step], parts = decompose(t);
      return [
        'Die Hebel haben die Werte 128, 64, 32, 16, 8, 4, 2 und 1. Die aktuelle Energie ist die <b>Summe</b> aller eingeschalteten Hebel.',
        'Beginne beim größten Wert, der noch in ' + t + ' hineinpasst, schalte ihn ein und ziehe ihn ab. Mach mit dem Rest weiter, bis 0 übrig bleibt.',
        t + ' = ' + parts.join(' + ') + '. Schalte also genau diese Hebel ein: Muster <b>' + bin(t) + '</b>.'
      ];
    },

    mount: function (el, c) {
      root = el; ctx = c; locked = false;
      bits = [0, 0, 0, 0, 0, 0, 0, 0];
      render();
    },
    unmount: function () { timers.forEach(clearTimeout); timers = []; root = null; }
  };

  function sum() { var s = 0; bits.forEach(function (b, i) { if (b) s += VALUES[i]; }); return s; }

  function render() {
    var step = ctx.step;
    var gens = TARGETS.map(function (t, i) {
      var cls = i < step ? 'done' : i === step ? 'cur' : '';
      return '<div class="gen ' + cls + '"><div class="gn">GENERATOR ' + ['I', 'II', 'III'][i] + '</div>' +
        '<div class="gt">' + (i <= step ? t : '??') + '</div>' +
        '<div class="gs">' + (i < step ? '● LÄUFT' : i === step ? 'BENÖTIGT' : 'WARTET') + '</div></div>';
    }).join('');
    var levers = VALUES.map(function (v, i) {
      return '<div class="lever ' + (bits[i] ? 'on' : '') + '" data-i="' + i + '" role="switch" aria-checked="' + !!bits[i] + '" tabindex="0">' +
        '<div class="lv">' + v + '</div><div class="slot"><div class="knob"></div></div><div class="bit">' + bits[i] + '</div></div>';
    }).join('');

    root.innerHTML =
      '<div class="pz-head"><h2 class="pz-title"><small>SEKTOR 1 · BINÄRZAHLEN</small>Generatorsteuerung</h2>' +
      '<div class="pz-status">Bitmuster: <b id="p1-pattern" style="color:#ffd84d;letter-spacing:.2em">' + bits.join('') + '</b></div></div>' +
      '<div class="gens">' + gens + '</div>' +
      '<div class="meter"><div class="ml">AKTUELLE<br>ENERGIE</div><div class="mv" id="p1-val">' + sum() + '</div>' +
      '<div><div class="mbar"><i id="p1-bar"></i><s id="p1-mark"></s></div><div class="ml" style="text-align:left;margin-top:6px">0 ······ 255</div></div></div>' +
      '<div class="levers">' + levers + '</div>' +
      '<div class="pz-msg" id="p1-msg"></div>';

    root.querySelectorAll('.lever').forEach(function (lv) {
      var fn = function () {
        if (locked) return;
        var i = +lv.getAttribute('data-i');
        bits[i] = bits[i] ? 0 : 1;
        ctx.sfx.toggle(bits[i]);
        lv.classList.toggle('on', !!bits[i]);
        lv.setAttribute('aria-checked', !!bits[i]);
        lv.querySelector('.bit').textContent = bits[i];
        update();
      };
      lv.addEventListener('click', fn);
      lv.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fn(); } });
    });
    update(true);
  }

  function update(silent) {
    var step = ctx.step, t = TARGETS[step], s = sum();
    var v = root.querySelector('#p1-val');
    v.textContent = s;
    root.querySelector('#p1-pattern').textContent = bits.join('');
    root.querySelector('#p1-bar').style.width = (s / 255 * 100) + '%';
    root.querySelector('#p1-mark').style.left = (t / 255 * 100) + '%';
    var msg = root.querySelector('#p1-msg');
    v.classList.remove('over');
    if (s === t) {
      locked = true;
      ctx.msg(msg, '✔ Exakt ' + t + '! Generator ' + ['I', 'II', 'III'][step] + ' springt an …', 'good');
      ctx.sfx.good();
      timers.push(setTimeout(function () {
        if (!root) return;
        if (step + 1 >= TARGETS.length) { ctx.solve(); return; }
        ctx.sfx.powerUp();
        ctx.setStep(step + 1);
        bits = [0, 0, 0, 0, 0, 0, 0, 0];
        locked = false;
        render();
        ctx.msg(root.querySelector('#p1-msg'), 'Generator läuft! Weiter zum nächsten.', 'good');
      }, 1300));
    } else if (s > t) {
      void v.offsetWidth; v.classList.add('over');
      if (!silent) ctx.sfx.error();
      ctx.msg(msg, '⚠ Überlastung! ' + s + ' ist ' + (s - t) + ' zu viel.', 'bad');
    } else {
      ctx.msg(msg, s === 0 ? 'Alle Hebel aus. Benötigt: ' + t : 'Noch ' + (t - s) + ' Einheiten bis zum Ziel.', 'info');
    }
  }
})(window.BO);
