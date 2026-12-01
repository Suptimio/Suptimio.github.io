/* =========================================================
   Sektor 3 · KRYPTO-ARCHIV · Thema: Verschlüsselung (Caesar)
   Mit Häufigkeitsanalyse den Schlüssel finden, mit der
   Chiffrierscheibe entschlüsseln, Passwort eingeben.
   ========================================================= */
(function (BO) {
  'use strict';

  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var PLAIN = 'EWIGE DATEN LEBEN WEITER. DAS PASSWORT HEISST GEDAECHTNIS';
  var KEY = 7;
  var PASSWORD = 'GEDAECHTNIS';

  function caesar(txt, k) {
    return txt.replace(/[A-Z]/g, function (ch) { return ABC[(ABC.indexOf(ch) + k + 26) % 26]; });
  }
  var CIPHER = caesar(PLAIN, KEY);

  var root = null, ctx = null, shift = 0, scratch = {}, hl = null, drag = null;
  var STEP_DEG = 360 / 26;

  BO.puzzles = BO.puzzles || {};
  BO.puzzles.s3 = {
    id: 's3',
    name: 'Krypto-Archiv',
    topic: 'Verschlüsselung',
    color: '#b77dff',
    char: 'krypta',
    fragment: '01000111',
    steps: 1,
    blurb: 'Das Gedächtnis des Netzes: Hier lagern Jahrtausende an Daten – sicher verschlüsselt. So sicher, dass nicht einmal die Archivarin selbst mehr hineinkommt.',

    intro: [
      { who: 'krypta', text: 'Halt! Wer da? ... Ein Paket. Hmpf. Ich bin *Krypta*, Hüterin des Archivs. Hier kommt niemand ohne Passwort hinein.' },
      { who: 'krypta', text: 'Leider ... auch ich nicht. Der Blackout hat mein Gedächtnis gelöscht. Zum Glück habe ich mein Passwort notiert. Verschlüsselt, versteht sich.' },
      { who: 'krypta', text: 'Ich nutze die Methode von *Julius Caesar*: Jeder Buchstabe wird um dieselbe Anzahl Stellen im Alphabet verschoben. Nur ... um wie viele? Vergessen.' },
      { who: 'krypta', text: 'Meine Analysemaschine zählt, wie oft jeder Buchstabe in der Notiz vorkommt. Und eines weiß ich noch: Im Deutschen ist *E* der häufigste Buchstabe.' },
      { who: 'krypta', text: 'Mit der Chiffrierscheibe kannst du entschlüsseln: außen der Klartext, innen der Geheimtext. Unten kannst du Buchstaben notieren. Und dann – das Passwort, bitte.' }
    ],
    outro: [
      { who: 'krypta', text: '*GEDÄCHTNIS*. Natürlich! Ich hätte es wissen müssen ... wenn ich eins gehabt hätte.' },
      { who: 'krypta', text: 'Die Häufigkeitsanalyse hat schon im 9. Jahrhundert der Gelehrte *Al-Kindi* beschrieben. Damit war Caesars Trick geknackt – heute nutzen wir viel stärkere Verfahren.' },
      { who: 'krypta', text: 'Nimm dieses Fragment: *01000111*. Und erzähl niemandem mein Passwort. Hop am Router-Knoten wartet schon auf dich.' }
    ],
    knowledge: {
      title: 'Caesar-Verschlüsselung & Häufigkeitsanalyse',
      html: '<p>Bei der <b>Caesar-Verschlüsselung</b> wird jeder Buchstabe um eine feste Zahl verschoben – bei Schlüssel 7 wird A zu H, B zu I usw. Es gibt nur 25 sinnvolle Schlüssel, daher ist das Verfahren leicht zu knacken.</p><p>Noch schneller geht es mit der <b>Häufigkeitsanalyse</b>: In deutschen Texten ist E mit ca. 17 % der häufigste Buchstabe, gefolgt von N, I, S und R. Der häufigste Geheimbuchstabe verrät daher meist den Schlüssel. Moderne Verfahren wie <b>AES</b> verwenden Schlüssel mit 128 Bit oder mehr – unknackbar durch Ausprobieren.</p>'
    },

    task: function () {
      return 'Finde den <b>Schlüssel</b> der verschlüsselten Notiz, entschlüssle sie mit der <b>Chiffrierscheibe</b> und gib das <b>Passwort</b> ein. Drehe die innere Scheibe mit den Pfeilen oder per Maus.';
    },
    hints: function () {
      return [
        'Schau dir die <b>Häufigkeitsanalyse</b> an: Welcher Geheimbuchstabe kommt mit Abstand am häufigsten vor? Er steht vermutlich für das <b>E</b>.',
        'Der häufigste Geheimbuchstabe ist <b>L</b>. Drehe die innere Scheibe, bis das <b>L</b> (innen) unter dem <b>E</b> (außen) steht – das ist Verschiebung <b>7</b>. Jetzt kannst du jeden Geheimbuchstaben innen suchen und außen den Klartext ablesen.',
        'Schlüssel 7. Die Notiz lautet: „EWIGE DATEN LEBEN WEITER. DAS PASSWORT HEISST GEDAECHTNIS“. Das Passwort ist <b>GEDAECHTNIS</b>.'
      ];
    },

    mount: function (el, c) { root = el; ctx = c; shift = 0; scratch = {}; hl = null; render(); },
    unmount: function () { root = null; window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); }
  };

  function freq() {
    var f = {}; ABC.split('').forEach(function (c) { f[c] = 0; });
    CIPHER.replace(/[A-Z]/g, function (c) { f[c]++; return c; });
    return f;
  }

  function diskSVG() {
    var outer = '', inner = '';
    for (var i = 0; i < 26; i++) {
      var a = (i * STEP_DEG - 90) * Math.PI / 180;
      outer += '<text x="' + (Math.cos(a) * 148).toFixed(1) + '" y="' + (Math.sin(a) * 148).toFixed(1) + '" transform="rotate(' + (i * STEP_DEG) + ' ' + (Math.cos(a) * 148).toFixed(1) + ' ' + (Math.sin(a) * 148).toFixed(1) + ')">' + ABC[i] + '</text>';
      inner += '<text x="' + (Math.cos(a) * 108).toFixed(1) + '" y="' + (Math.sin(a) * 108).toFixed(1) + '" transform="rotate(' + (i * STEP_DEG) + ' ' + (Math.cos(a) * 108).toFixed(1) + ' ' + (Math.sin(a) * 108).toFixed(1) + ')">' + ABC[i] + '</text>';
    }
    var ticks = '';
    for (var j = 0; j < 26; j++) {
      var b = ((j + 0.5) * STEP_DEG - 90) * Math.PI / 180;
      ticks += '<line x1="' + (Math.cos(b) * 132).toFixed(1) + '" y1="' + (Math.sin(b) * 132).toFixed(1) + '" x2="' + (Math.cos(b) * 164).toFixed(1) + '" y2="' + (Math.sin(b) * 164).toFixed(1) + '" stroke="rgba(183,125,255,.18)"/>';
    }
    // Zeiger oben (Sektor um 0°)
    var w = STEP_DEG / 2 * Math.PI / 180;
    var p1 = [Math.sin(-w) * 172, -Math.cos(-w) * 172], p2 = [Math.sin(w) * 172, -Math.cos(w) * 172];
    var p3 = [Math.sin(w) * 88, -Math.cos(w) * 88], p4 = [Math.sin(-w) * 88, -Math.cos(-w) * 88];
    return '<svg class="disk" id="p3-disk" viewBox="-180 -180 360 360">' +
      '<circle r="172" fill="#0c0818" stroke="rgba(183,125,255,.5)" stroke-width="2"/>' + ticks +
      '<g class="outer">' + outer + '</g>' +
      '<g id="inner-ring" style="transform:rotate(' + (-shift * STEP_DEG) + 'deg)">' +
      '<circle r="130" fill="#140c26" stroke="#b77dff" stroke-width="2"/>' +
      '<circle r="88" fill="#0c0818" stroke="rgba(183,125,255,.4)"/>' +
      '<g class="inner">' + inner + '</g>' +
      '<path d="M0 -84 L-6 -72 L6 -72 Z" fill="#b77dff"/>' +
      '</g>' +
      '<path d="M' + p1[0] + ' ' + p1[1] + ' L' + p2[0] + ' ' + p2[1] + ' L' + p3[0] + ' ' + p3[1] + ' L' + p4[0] + ' ' + p4[1] + ' Z" fill="rgba(255,255,255,.07)" stroke="#fff" stroke-width="1.5" pointer-events="none"/>' +
      '<circle r="56" fill="#0a0614" stroke="rgba(183,125,255,.3)" pointer-events="none"/>' +
      '<text y="-10" style="font-size:12px;fill:#7d8db0;letter-spacing:.2em" pointer-events="none">KLARTEXT</text>' +
      '<text y="6" style="font-size:9px;fill:#7d8db0" pointer-events="none">außen</text>' +
      '<text y="24" style="font-size:12px;fill:#b77dff;letter-spacing:.15em" pointer-events="none">GEHEIM · innen</text>' +
      '</svg>';
  }

  function render() {
    var f = freq(), max = 0;
    Object.keys(f).forEach(function (k) { if (f[k] > max) max = f[k]; });
    var bars = ABC.split('').map(function (c) {
      return '<div class="fb" title="' + c + ': ' + f[c] + '×"><em>' + (f[c] || '') + '</em><i style="height:' + (f[c] / max * 80) + '%"></i><span>' + c + '</span></div>';
    }).join('');

    var idx = 0;
    var words = CIPHER.split(' ').map(function (w) {
      return '<div class="cword">' + w.split('').map(function (ch) {
        if (!/[A-Z]/.test(ch)) return '<div class="cchar punct"><span class="c">' + ch + '</span></div>';
        var i = idx++;
        return '<div class="cchar" data-ch="' + ch + '"><span class="c">' + ch + '</span><input maxlength="1" data-i="' + i + '" value="' + (scratch[i] || '') + '" aria-label="Notiz für ' + ch + '"></div>';
      }).join('') + '</div>';
    }).join('');

    root.innerHTML =
      '<div class="pz-head"><h2 class="pz-title"><small>SEKTOR 3 · VERSCHLÜSSELUNG</small>Archivtür · Passwortschutz</h2>' +
      '<div class="pz-status">Tresor: <b style="color:#ff4466">VERRIEGELT</b></div></div>' +
      '<div class="crypto-grid">' +
      '<div class="disk-wrap">' + diskSVG() +
      '<div class="disk-ctrl"><button class="btn small" id="p3-l">◀</button><div class="shift" id="p3-shift"></div><button class="btn small" id="p3-r">▶</button></div></div>' +
      '<div><div class="cipher-box"><h4>Verschlüsselte Notiz von Krypta</h4><div class="cipher-words">' + words + '</div>' +
      '<div style="font-size:12px;color:#7d8db0;margin-top:10px">Klicke auf einen Buchstaben, um alle gleichen hervorzuheben. In die Kästchen kannst du den Klartext notieren.</div></div>' +
      '<div class="freq-box"><h4>Häufigkeitsanalyse der Notiz</h4><div class="freq">' + bars + '</div></div>' +
      '<div class="pw-row"><input id="p3-pw" placeholder="PASSWORT" autocomplete="off" spellcheck="false"><button class="btn" id="p3-go" style="--c:#b77dff">Entsperren</button></div>' +
      '<div class="pz-msg" id="p3-msg"></div></div></div>';

    updateShift();
    root.querySelector('#p3-l').onclick = function () { rotate(-1); };
    root.querySelector('#p3-r').onclick = function () { rotate(1); };

    // Ziehen der inneren Scheibe
    var ring = root.querySelector('#inner-ring');
    ring.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      drag = { a0: angleOf(e), s0: shift };
      ring.classList.add('dragging');
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    // Notizen
    var inputs = root.querySelectorAll('.cchar input');
    inputs.forEach(function (inp, k) {
      inp.addEventListener('input', function () {
        inp.value = inp.value.toUpperCase().replace(/[^A-ZÄÖÜ]/g, '');
        scratch[inp.getAttribute('data-i')] = inp.value;
        if (inp.value && inputs[k + 1]) inputs[k + 1].focus();
      });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !inp.value && inputs[k - 1]) { inputs[k - 1].focus(); }
        if (e.key === 'ArrowRight' && inputs[k + 1]) inputs[k + 1].focus();
        if (e.key === 'ArrowLeft' && inputs[k - 1]) inputs[k - 1].focus();
      });
    });
    root.querySelectorAll('.cchar .c').forEach(function (c) {
      c.style.cursor = 'pointer';
      c.addEventListener('click', function () {
        var ch = c.parentNode.getAttribute('data-ch');
        hl = hl === ch ? null : ch;
        ctx.sfx.click();
        root.querySelectorAll('.cchar').forEach(function (x) { x.classList.toggle('hl', !!hl && x.getAttribute('data-ch') === hl); });
      });
    });

    var pw = root.querySelector('#p3-pw');
    pw.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    root.querySelector('#p3-go').onclick = submit;
  }

  function angleOf(e) {
    var svg = root.querySelector('#p3-disk').getBoundingClientRect();
    var cx = svg.left + svg.width / 2, cy = svg.top + svg.height / 2;
    return Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI;
  }
  function onMove(e) {
    if (!drag || !root) return;
    var d = angleOf(e) - drag.a0;
    var ring = root.querySelector('#inner-ring');
    ring.style.transform = 'rotate(' + (-drag.s0 * STEP_DEG + d) + 'deg)';
    var s = Math.round(drag.s0 - d / STEP_DEG);
    s = ((s % 26) + 26) % 26;
    if (s !== shift) { shift = s; ctx.sfx.click(); updateShift(true); }
  }
  function onUp() {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    if (!root) return;
    var ring = root.querySelector('#inner-ring');
    ring.classList.remove('dragging');
    // auf nächste Position einrasten (kürzester Weg)
    var cur = -drag.s0 * STEP_DEG;
    ring.style.transform = 'rotate(' + nearestAngle(cur) + 'deg)';
    drag = null;
  }
  function nearestAngle() {
    // Ziel-Winkel möglichst nah am aktuellen Transform wählen (keine Rückwärts-Rotation über 360°)
    var ring = root.querySelector('#inner-ring');
    var m = /rotate\((-?[\d.]+)deg\)/.exec(ring.style.transform);
    var curA = m ? parseFloat(m[1]) : 0;
    var target = -shift * STEP_DEG;
    while (target - curA > 180) target -= 360;
    while (target - curA < -180) target += 360;
    return target;
  }

  function rotate(d) {
    shift = (shift + d + 26) % 26;
    ctx.sfx.click();
    var ring = root.querySelector('#inner-ring');
    ring.style.transform = 'rotate(' + nearestAngle() + 'deg)';
    updateShift();
  }

  function updateShift() {
    root.querySelector('#p3-shift').innerHTML = 'Verschiebung <b>' + shift + '</b><br><span style="font-size:12px">A → ' + ABC[shift] + ' · E → ' + ABC[(4 + shift) % 26] + '</span>';
  }

  function norm(s) { return s.toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/[^A-Z]/g, ''); }

  function submit() {
    var pw = root.querySelector('#p3-pw'), msg = root.querySelector('#p3-msg');
    var v = norm(pw.value);
    if (!v) return;
    if (v === PASSWORD) {
      ctx.sfx.success();
      ctx.msg(msg, '✔ ZUGRIFF GEWÄHRT', 'good');
      pw.disabled = true;
      root.querySelector('.pz-status').innerHTML = 'Tresor: <b style="color:#4dff9a">OFFEN</b>';
      setTimeout(function () { if (root) ctx.solve(); }, 1200);
    } else {
      ctx.sfx.error();
      BO.ui.shake(pw);
      var near = v === caesar(PASSWORD, KEY) ? ' (Das ist noch verschlüsselt!)' : '';
      ctx.msg(msg, '✖ ZUGRIFF VERWEIGERT' + near, 'bad');
    }
  }
})(window.BO);
