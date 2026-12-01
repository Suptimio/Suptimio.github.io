/* =========================================================
   Sektor 5 · PIXELVIERTEL · Thema: Farben (RGB & Hexadezimal)
   Die Leuchtschilder kennen nur noch ihre Hex-Farbcodes.
   Die Mischregler zeigen Dezimalwerte → umrechnen!
   ========================================================= */
(function (BO) {
  'use strict';

  var SIGNS = [
    { name: 'CAFÉ CACHE', hex: '#00FFFF' },
    { name: 'BIT-BAR',    hex: '#FF8800' },
    { name: 'PIXELWERK',  hex: '#9933CC' }
  ];
  var CH = [
    { k: 'r', n: 'R', label: 'Rot',  c: '#ff3355' },
    { k: 'g', n: 'G', label: 'Grün', c: '#33ff77' },
    { k: 'b', n: 'B', label: 'Blau', c: '#3377ff' }
  ];
  var STEP = 17; // 0x11 – 16 Stufen pro Kanal

  function rgbOf(hex) { var n = parseInt(hex.slice(1), 16); return { r: n >> 16 & 255, g: n >> 8 & 255, b: n & 255 }; }

  var root = null, ctx = null, mix = { r: 0, g: 0, b: 0 }, locked = false, timers = [];

  BO.puzzles = BO.puzzles || {};
  BO.puzzles.s5 = {
    id: 's5',
    name: 'Pixelviertel',
    topic: 'Farbcodes',
    color: '#ff4fd8',
    char: 'pixel',
    fragment: '01001110',
    steps: 3,
    blurb: 'Das bunteste Viertel des Cyberspace – eigentlich. Jedes Bild, jedes Video, jedes Emoji wird hier aus Lichtpunkten gemischt. Jetzt ist alles grau.',

    intro: [
      { who: 'pixel', text: 'Oh! Ein Besucher! Entschuldige das Grau. Ich bin *Pixel*, Lichtkünstler. Früher hat dieses Viertel in Millionen Farben geleuchtet.' },
      { who: 'pixel', text: 'Die Leuchtschilder sind unsere Wegweiser. Aber der Blackout hat ihre Farben gelöscht. Übrig sind nur ihre *Farbcodes*, wie #00FFFF.' },
      { who: 'pixel', text: 'Jede Bildschirmfarbe wird aus drei Lichtern gemischt: *Rot, Grün und Blau* – jedes mit einer Stärke von 0 bis 255.' },
      { who: 'pixel', text: 'Das Problem: Die Codes sind im *Hexadezimalsystem* geschrieben, meine Mischregler zeigen aber normale Dezimalzahlen. Kannst du umrechnen?' }
    ],
    outro: [
      { who: 'pixel', text: 'Sieh nur! CAFÉ CACHE in Cyan, die BIT-BAR in Orange, das PIXELWERK in Violett! Das Viertel strahlt wieder!' },
      { who: 'pixel', text: 'Mit drei Kanälen zu je 256 Stufen kann ein Bildschirm über *16,7 Millionen* Farben mischen. Wunderschön, oder?' },
      { who: 'pixel', text: 'Mein Fragment für dich: *01001110*. Das war das letzte! Bring alle fünf zum *KERNEL* in der Mitte.' }
    ],
    knowledge: {
      title: 'RGB-Farben & Hexadezimalsystem',
      html: '<p>Bildschirme mischen Farben <b>additiv</b> aus rotem, grünem und blauem Licht. Rot + Grün = Gelb, Grün + Blau = Cyan, alle drei voll = Weiß. Jeder Kanal hat 256 Stufen (0–255) – das passt genau in ein Byte.</p><p>Webseiten schreiben Farben im <b>Hexadezimalsystem</b> (Basis 16): Ziffern 0–9 und A–F (A = 10 … F = 15). Ein Paar wie <b>CC</b> bedeutet 12 · 16 + 12 = 204. <b>#9933CC</b> ist also Rot 153, Grün 51, Blau 204.</p>'
    },

    task: function (step) {
      var s = SIGNS[step];
      return 'Das Schild <b>' + s.name + '</b> hat den Farbcode <b style="font-family:monospace;letter-spacing:.1em">' + s.hex + '</b>. Rechne die drei Hex-Paare (Rot, Grün, Blau) in Dezimalzahlen um und stelle sie an den Reglern ein.';
    },
    hints: function (step) {
      return [
        [
          'Ein Farbcode <b>#RRGGBB</b> besteht aus drei Paaren: erst Rot, dann Grün, dann Blau. Jedes Paar ist eine Zahl im 16er-System von 00 (aus) bis FF (volle Stärke).',
          'Im Hexadezimalsystem gilt A = 10, B = 11, C = 12, D = 13, E = 14, F = 15. Wert eines Paares = erste Ziffer · 16 + zweite Ziffer. FF = 15 · 16 + 15.',
          '#00FFFF → Rot <b>0</b>, Grün <b>255</b>, Blau <b>255</b>.'
        ],
        [
          'Zerlege den Code: <b>FF</b> | <b>88</b> | <b>00</b> – also Rot, Grün, Blau.',
          'FF kennst du schon (255). Für 88 gilt: 8 · 16 + 8.',
          '#FF8800 → Rot <b>255</b>, Grün <b>136</b>, Blau <b>0</b>.'
        ],
        [
          'Zerlege den Code: <b>99</b> | <b>33</b> | <b>CC</b>. Denk dran: C steht für 12.',
          '99 = 9 · 16 + 9, 33 = 3 · 16 + 3, CC = 12 · 16 + 12.',
          '#9933CC → Rot <b>153</b>, Grün <b>51</b>, Blau <b>204</b>.'
        ]
      ][step];
    },

    mount: function (el, c) { root = el; ctx = c; mix = { r: 0, g: 0, b: 0 }; locked = false; render(); },
    unmount: function () { timers.forEach(clearTimeout); timers = []; root = null; }
  };

  function render() {
    var step = ctx.step;
    var signs = SIGNS.map(function (s, i) {
      var cls = i < step ? 'done' : i === step ? 'cur' : '';
      return '<div class="sign ' + cls + '" style="--sc:' + s.hex + '"><div class="sn">' + s.name + '</div>' +
        '<div class="sh">' + (i <= step ? s.hex : '#??????') + '</div></div>';
    }).join('');
    var chans = CH.map(function (c) {
      return '<div class="chan" style="--cc:' + c.c + '"><span class="cn" style="color:' + c.c + '">' + c.n + '</span>' +
        '<button class="pm" data-k="' + c.k + '" data-d="-1" aria-label="' + c.label + ' verringern">−</button>' +
        '<input type="range" min="0" max="255" step="' + STEP + '" value="' + mix[c.k] + '" data-k="' + c.k + '" aria-label="' + c.label + '">' +
        '<button class="pm" data-k="' + c.k + '" data-d="1" aria-label="' + c.label + ' erhöhen">+</button>' +
        '<span class="cv" id="p5-v-' + c.k + '">' + mix[c.k] + '</span></div>';
    }).join('');

    root.innerHTML =
      '<div class="pz-head"><h2 class="pz-title"><small>SEKTOR 5 · FARBCODES</small>Lichtmischpult</h2>' +
      '<div class="pz-status">Schild ' + (step + 1) + ' / 3</div></div>' +
      '<div class="signs">' + signs + '</div>' +
      '<div class="mixer"><div class="rgb-venn" title="Additive Farbmischung"><i class="r"></i><i class="g"></i><i class="b"></i></div>' +
      '<div><div class="mix-result"><div class="swatch" id="p5-sw"></div><div class="info">Gemischte Farbe<br><b id="p5-info"></b><br><span style="font-size:12px">Regler in 16 Stufen: 0, 17, 34, … 255</span></div></div>' +
      chans + '</div></div>' +
      '<div class="pz-msg" id="p5-msg"></div>';

    root.querySelectorAll('input[type=range]').forEach(function (inp) {
      inp.addEventListener('input', function () { mix[inp.getAttribute('data-k')] = +inp.value; ctx.sfx.type(); update(); });
    });
    root.querySelectorAll('.pm').forEach(function (b) {
      b.addEventListener('click', function () {
        if (locked) return;
        var k = b.getAttribute('data-k');
        mix[k] = Math.max(0, Math.min(255, mix[k] + (+b.getAttribute('data-d')) * STEP));
        root.querySelector('input[data-k=' + k + ']').value = mix[k];
        ctx.sfx.click();
        update();
      });
    });
    update(true);
  }

  function update(silent) {
    var step = ctx.step, t = rgbOf(SIGNS[step].hex);
    CH.forEach(function (c) { root.querySelector('#p5-v-' + c.k).textContent = mix[c.k]; });
    var col = 'rgb(' + mix.r + ',' + mix.g + ',' + mix.b + ')';
    var sw = root.querySelector('#p5-sw');
    sw.style.background = col;
    sw.style.boxShadow = '0 0 30px ' + col;
    root.querySelector('.rgb-venn .r').style.background = 'rgb(' + mix.r + ',0,0)';
    root.querySelector('.rgb-venn .g').style.background = 'rgb(0,' + mix.g + ',0)';
    root.querySelector('.rgb-venn .b').style.background = 'rgb(0,0,' + mix.b + ')';
    root.querySelector('#p5-info').textContent = 'R ' + mix.r + ' · G ' + mix.g + ' · B ' + mix.b;
    var msg = root.querySelector('#p5-msg');
    if (locked) return;
    if (mix.r === t.r && mix.g === t.g && mix.b === t.b) {
      locked = true;
      ctx.sfx.success();
      var signEl = root.querySelectorAll('.sign')[step];
      signEl.classList.add('done');
      ctx.msg(msg, '✔ ' + SIGNS[step].name + ' leuchtet wieder!', 'good');
      root.querySelectorAll('input, .pm').forEach(function (x) { x.disabled = true; });
      timers.push(setTimeout(function () {
        if (!root) return;
        if (step + 1 >= SIGNS.length) { ctx.solve(); return; }
        ctx.setStep(step + 1);
        mix = { r: 0, g: 0, b: 0 }; locked = false;
        render();
      }, 1500));
    } else if (!silent) {
      ctx.msg(msg, 'Das Schild bleibt dunkel … Die Farbe stimmt noch nicht exakt.', 'info');
    } else {
      ctx.msg(msg, '', '');
    }
  }
})(window.BO);
