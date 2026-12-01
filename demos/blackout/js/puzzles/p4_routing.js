/* =========================================================
   Sektor 4 · ROUTER-KNOTEN · Thema: Netzwerke / kürzeste Wege
   Ein Testpaket muss auf dem schnellsten Weg (kleinste
   Summe der Verzögerungen) zum Kernel-Tor geschickt werden.
   ========================================================= */
(function (BO) {
  'use strict';

  var NODES = {
    S: { x: 70,  y: 230, l: 'Start' },
    A: { x: 220, y: 110, l: 'Modem' },
    B: { x: 220, y: 350, l: 'Switch' },
    C: { x: 400, y: 60,  l: 'Satellit' },
    D: { x: 400, y: 230, l: 'Glasfaser' },
    E: { x: 400, y: 400, l: 'Funkmast' },
    F: { x: 590, y: 120, l: 'Seekabel' },
    G: { x: 590, y: 340, l: 'Rechenzentrum' },
    Z: { x: 750, y: 230, l: 'Kernel-Tor' }
  };
  var EDGES = [
    ['S', 'A', 4], ['S', 'B', 2], ['A', 'C', 5], ['A', 'D', 3], ['B', 'D', 6], ['B', 'E', 3],
    ['C', 'F', 4], ['D', 'F', 7], ['D', 'G', 2], ['E', 'G', 5], ['F', 'Z', 3], ['G', 'Z', 6]
  ];
  var ROUNDS = [{ dead: [] }, { dead: ['D'] }];

  var root = null, ctx = null, path = ['S'], busy = false, raf = null, timers = [];

  BO.puzzles = BO.puzzles || {};
  BO.puzzles.s4 = {
    id: 's4',
    name: 'Router-Knoten',
    topic: 'Netzwerke',
    color: '#3de0ff',
    char: 'hop',
    fragment: '01001001',
    steps: 2,
    blurb: 'Das Verkehrskreuz des Cyberspace. Hier entscheidet sich, welchen Weg jedes Datenpaket nimmt – und nach dem Blackout weiß kein Router mehr, wo es langgeht.',

    intro: [
      { who: 'hop', text: 'Hop-hop! Endlich Verkehr! Ich bin *Hop*, Paketbote am Router-Knoten. Normalerweise flitzen hier Milliarden Pakete pro Sekunde durch.' },
      { who: 'hop', text: 'Seit dem Blackout haben die Router ihre Routing-Tabellen verloren. Sie wissen nicht mehr, welcher Weg der *schnellste* ist.' },
      { who: 'hop', text: 'Hilf mir, ein Testpaket von hier zum *Kernel-Tor* zu schicken. Jede Leitung hat eine Verzögerung in Millisekunden (ms).' },
      { who: 'hop', text: 'Klicke dich von Knoten zu Knoten. Der schnellste Weg ist der mit der *kleinsten Summe* – nicht unbedingt der mit den wenigsten Stationen!' }
    ],
    outro: [
      { who: 'hop', text: 'Zack! Blitzschnell angekommen – und sogar mit Ausfall umgeleitet. Genau so arbeitet das echte Internet!' },
      { who: 'hop', text: 'Fällt irgendwo eine Leitung aus, suchen die Router einfach einen neuen Weg. Deshalb ist das Netz so robust.' },
      { who: 'hop', text: 'Hier, dein Fragment: *01001001*. Jetzt fehlt nur noch das Pixelviertel – Pixel sitzt da ganz allein im Dunkeln.' }
    ],
    knowledge: {
      title: 'Routing & kürzeste Wege',
      html: '<p>Im Internet werden Daten in kleine <b>Pakete</b> zerlegt. <b>Router</b> leiten jedes Paket Schritt für Schritt weiter – idealerweise auf dem schnellsten Weg. Mathematisch ist das Netz ein <b>Graph</b> aus Knoten und gewichteten Kanten.</p><p>Den kürzesten Weg findet z. B. der <b>Dijkstra-Algorithmus</b> (1959): Er berechnet für jeden Knoten die kleinste bekannte Entfernung vom Start und erweitert immer den Knoten mit der aktuell kleinsten Entfernung. Fällt ein Knoten aus, wird einfach neu gerechnet.</p>'
    },

    task: function (step) {
      return step === 0
        ? 'Schicke das Testpaket von <b>Start</b> zum <b>Kernel-Tor</b> – auf dem Weg mit der <b>kleinsten Gesamtverzögerung</b>. Klicke benachbarte Knoten nacheinander an. Ein Klick auf den letzten Knoten nimmt ihn zurück.'
        : 'Achtung: Der Knoten <b>Glasfaser</b> ist ausgefallen! Finde den neuen <b>schnellsten Weg</b> zum Kernel-Tor.';
    },
    hints: function (step) {
      return step === 0 ? [
        'Zähle nicht die Stationen, sondern addiere die <b>ms-Werte</b> der Leitungen. Notiere dir für jeden Knoten, wie schnell du ihn <b>frühestens</b> erreichen kannst – angefangen beim Start.',
        'Vorsicht, Falle: Der günstigste erste Schritt (2 ms zum Switch) führt nicht zum besten Ergebnis! Frühestens erreichbar: Modem in 4, Glasfaser in 7, Rechenzentrum in 9 ms.',
        'Start → Modem → Glasfaser → Rechenzentrum → Kernel-Tor = 4 + 3 + 2 + 6 = <b>15 ms</b>.'
      ] : [
        'Alle Leitungen über den ausgefallenen Glasfaser-Knoten sind gesperrt. Welche Wege zum Kernel-Tor bleiben übrig?',
        'Es bleiben zwei Routen: oben über Modem, Satellit und Seekabel – oder unten über Switch, Funkmast und Rechenzentrum. Rechne beide aus.',
        'Beide sind gleich schnell: Start → Modem → Satellit → Seekabel → Kernel-Tor = <b>16 ms</b>, oder Start → Switch → Funkmast → Rechenzentrum → Kernel-Tor = <b>16 ms</b>.'
      ];
    },

    mount: function (el, c) { root = el; ctx = c; path = ['S']; busy = false; render(); },
    unmount: function () { cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; root = null; }
  };

  function dead() { return ROUNDS[ctx.step].dead; }
  function isDead(n) { return dead().indexOf(n) >= 0; }
  function edgeW(a, b) {
    for (var i = 0; i < EDGES.length; i++) {
      var e = EDGES[i];
      if ((e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)) return e[2];
    }
    return null;
  }
  function neighbors(n) {
    var out = [];
    EDGES.forEach(function (e) {
      if (e[0] === n) out.push(e[1]);
      else if (e[1] === n) out.push(e[0]);
    });
    return out.filter(function (x) { return !isDead(x); });
  }
  function total() { var s = 0; for (var i = 1; i < path.length; i++) s += edgeW(path[i - 1], path[i]); return s; }

  // Dijkstra – berechnet die optimale Gesamtverzögerung
  function optimum() {
    var dist = {}, done = {};
    Object.keys(NODES).forEach(function (k) { dist[k] = Infinity; });
    dist.S = 0;
    for (;;) {
      var u = null;
      Object.keys(dist).forEach(function (k) { if (!done[k] && !isDead(k) && (u === null || dist[k] < dist[u])) u = k; });
      if (u === null || dist[u] === Infinity) break;
      done[u] = true;
      neighbors(u).forEach(function (v) { var w = edgeW(u, v); if (dist[u] + w < dist[v]) dist[v] = dist[u] + w; });
    }
    return dist.Z;
  }

  function render() {
    var step = ctx.step;
    root.innerHTML =
      '<div class="pz-head"><h2 class="pz-title"><small>SEKTOR 4 · NETZWERKE</small>' + (step === 0 ? 'Testpaket 1 · Normalbetrieb' : 'Testpaket 2 · Störung!') + '</h2>' +
      '<div class="pz-status">Paket ' + (step + 1) + ' / 2</div></div>' +
      '<div class="route-wrap"><div><svg class="route-svg" id="p4-svg" viewBox="0 0 820 460"></svg><div class="pz-msg" id="p4-msg"></div></div>' +
      '<div class="route-side">' +
      '<div class="route-box"><h4>GEWÄHLTE ROUTE</h4><div class="route-path" id="p4-path"></div></div>' +
      '<div class="route-box"><h4>GESAMTVERZÖGERUNG</h4><div class="route-sum" id="p4-sum"></div></div>' +
      '<button class="btn" id="p4-send" disabled>Paket senden ▸</button>' +
      '<button class="btn ghost small" id="p4-reset">Route zurücksetzen</button>' +
      '</div></div>';
    root.querySelector('#p4-send').onclick = send;
    root.querySelector('#p4-reset').onclick = function () { if (busy) return; ctx.sfx.click(); path = ['S']; draw(); };
    draw();
  }

  function inPathEdge(a, b) {
    for (var i = 1; i < path.length; i++) if ((path[i - 1] === a && path[i] === b) || (path[i - 1] === b && path[i] === a)) return true;
    return false;
  }

  function draw() {
    var svg = root.querySelector('#p4-svg');
    var last = path[path.length - 1];
    var reach = last === 'Z' ? [] : neighbors(last).filter(function (n) { return path.indexOf(n) < 0; });
    var h = '';
    EDGES.forEach(function (e) {
      var a = NODES[e[0]], b = NODES[e[1]];
      var dd = isDead(e[0]) || isDead(e[1]);
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      h += '<g class="edge ' + (dd ? 'dead' : inPathEdge(e[0], e[1]) ? 'path' : '') + '">' +
        '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>' +
        '<rect class="wbg" x="' + (mx - 22) + '" y="' + (my - 12) + '" width="44" height="24" rx="12"/>' +
        '<text x="' + mx + '" y="' + my + '">' + e[2] + ' ms</text></g>';
    });
    Object.keys(NODES).forEach(function (k) {
      var n = NODES[k], cls = [];
      if (isDead(k)) cls.push('dead');
      else if (path.indexOf(k) >= 0) cls.push('inpath');
      else if (reach.indexOf(k) >= 0) cls.push('reach');
      if (k === 'Z') cls.push('end');
      var r = (k === 'S' || k === 'Z') ? 30 : 25;
      h += '<g class="rnode ' + cls.join(' ') + '" data-k="' + k + '" transform="translate(' + n.x + ' ' + n.y + ')">' +
        '<circle class="c" r="' + r + '"/>' +
        '<text class="n">' + (k === 'S' ? '▶' : k === 'Z' ? '⬢' : k) + '</text>' +
        '<text class="l" y="' + (r + 16) + '">' + n.l + (isDead(k) ? ' ✖' : '') + '</text></g>';
    });
    h += '<circle class="packet" id="p4-packet" r="8" cx="' + NODES.S.x + '" cy="' + NODES.S.y + '" opacity="0"/>';
    svg.innerHTML = h;

    svg.querySelectorAll('.rnode').forEach(function (g) {
      g.addEventListener('click', function () { clickNode(g.getAttribute('data-k')); });
    });

    root.querySelector('#p4-path').innerHTML = path.map(function (p) { return NODES[p].l; }).join(' <span style="color:#3de0ff">→</span> ');
    root.querySelector('#p4-sum').innerHTML = total() + ' <small>ms</small>';
    root.querySelector('#p4-send').disabled = last !== 'Z' || busy;
    var msg = root.querySelector('#p4-msg');
    if (!busy) {
      if (last === 'Z') ctx.msg(msg, 'Ziel erreicht. Bereit zum Senden!', 'info');
      else if (!reach.length) ctx.msg(msg, 'Sackgasse! Klicke auf den letzten Knoten, um zurückzugehen.', 'bad');
      else ctx.msg(msg, 'Wähle den nächsten Knoten (gestrichelt umrandet).', '');
    }
  }

  function clickNode(k) {
    if (busy) return;
    var last = path[path.length - 1];
    if (isDead(k)) { ctx.sfx.error(); ctx.msg(root.querySelector('#p4-msg'), 'Dieser Knoten ist ausgefallen!', 'bad'); return; }
    if (k === last && path.length > 1) { path.pop(); ctx.sfx.toggle(false); draw(); return; }
    if (last === 'Z') return;
    if (path.indexOf(k) >= 0) return;
    if (edgeW(last, k) === null) { ctx.sfx.error(); ctx.msg(root.querySelector('#p4-msg'), 'Keine direkte Leitung von ' + NODES[last].l + ' nach ' + NODES[k].l + '.', 'bad'); return; }
    path.push(k);
    ctx.sfx.toggle(true);
    draw();
  }

  function send() {
    if (busy || path[path.length - 1] !== 'Z') return;
    busy = true;
    root.querySelector('#p4-send').disabled = true;
    ctx.sfx.click();
    var pk = root.querySelector('#p4-packet');
    pk.setAttribute('opacity', '1');
    var segs = [];
    for (var i = 1; i < path.length; i++) segs.push({ a: NODES[path[i - 1]], b: NODES[path[i]], d: edgeW(path[i - 1], path[i]) * 110 });
    var si = 0, t0 = null;
    function anim(ts) {
      if (!root) return;
      if (t0 === null) t0 = ts;
      var s = segs[si], f = Math.min(1, (ts - t0) / s.d);
      pk.setAttribute('cx', s.a.x + (s.b.x - s.a.x) * f);
      pk.setAttribute('cy', s.a.y + (s.b.y - s.a.y) * f);
      if (f >= 1) { si++; t0 = ts; ctx.sfx.type(); if (si >= segs.length) { arrive(); return; } }
      raf = requestAnimationFrame(anim);
    }
    raf = requestAnimationFrame(anim);
  }

  function arrive() {
    var t = total(), opt = optimum(), msg = root.querySelector('#p4-msg');
    if (t === opt) {
      ctx.sfx.success();
      ctx.msg(msg, '✔ Paket angekommen in ' + t + ' ms – das ist der schnellste Weg!', 'good');
      timers.push(setTimeout(function () {
        if (!root) return;
        if (ctx.step + 1 >= ROUNDS.length) { ctx.solve(); return; }
        ctx.setStep(ctx.step + 1);
        path = ['S']; busy = false;
        ctx.sfx.glitch();
        BO.ui.flash();
        render();
        BO.ui.say([{ who: 'hop', text: 'Oh nein! Der *Glasfaser*-Knoten ist gerade durchgebrannt! Schnell, wir brauchen einen neuen Weg für das zweite Paket!' }], null, { dim: false });
      }, 1600));
    } else {
      ctx.sfx.error();
      ctx.msg(msg, '✖ Angekommen nach ' + t + ' ms. Hop: „Zu langsam! Es gibt einen schnelleren Weg.“', 'bad');
      timers.push(setTimeout(function () {
        if (!root) return;
        busy = false;
        var pk = root.querySelector('#p4-packet'); if (pk) pk.setAttribute('opacity', '0');
        root.querySelector('#p4-send').disabled = false;
      }, 900));
    }
  }
})(window.BO);
