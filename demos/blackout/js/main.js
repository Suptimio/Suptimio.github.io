/* =========================================================
   Spielsteuerung: Titel → Intro → Netzkarte → Sektoren → Finale
   ========================================================= */
(function (BO) {
  'use strict';

  var $ = BO.ui.$, esc = BO.ui.esc;
  var S;                                  // Spielstand (BO.Store.state)
  var ORDER = ['s1', 's2', 's3', 's4', 's5'];
  var current = null;                     // aktuell geöffneter Sektor
  var selected = null;                    // ausgewählter Knoten auf der Karte
  var timerOn = false;

  BO.puzzles = BO.puzzles || {};

  /* ---------------- Hilfsfunktionen ---------------- */
  function save() { BO.Store.save(); }
  function solvedCount() { return ORDER.filter(function (id) { return S.solved[id]; }).length; }
  function isUnlocked(id) {
    if (id === 'fin') return solvedCount() === 5;
    var i = ORDER.indexOf(id);
    return i === 0 || !!S.solved[ORDER[i - 1]];
  }
  function fmtTime(sec) {
    var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
    return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function updatePower(instant) {
    var n = solvedCount() + (S.solved.fin ? 1 : 0);
    var p = S.solved.fin ? 1 : 0.04 + n * 0.15;
    if (instant) BO.bg.jumpPower(p); else BO.bg.setPower(p);
    BO.sfx.setDronePower(p);
    var pct = Math.round(S.solved.fin ? 100 : n * 16.6);
    $('#power-fill').style.width = pct + '%';
    $('#power-pct').textContent = pct + '%';
  }

  function updateFragments() {
    var html = '';
    ORDER.forEach(function (id, i) {
      var P = BO.puzzles[id];
      html += '<span class="frag-slot ' + (S.solved[id] ? 'got' : '') + '" style="--fc:' + P.color + '" title="Fragment ' + (i + 1) + (S.solved[id] ? ': ' + P.fragment : ' – fehlt') + '">' + (i + 1) + '</span>';
    });
    $('#tb-fragments').innerHTML = html;
  }

  function updateSoundBtn() {
    $('#btn-sound').innerHTML = S.sound
      ? '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  }

  function setSound(on) {
    S.sound = on;
    BO.sfx.setEnabled(on);
    if (on && timerOn) BO.sfx.startDrone();
    updateSoundBtn();
    save();
  }

  function startTimer() {
    if (timerOn) return;
    timerOn = true;
    if (S.sound) BO.sfx.startDrone();
  }

  setInterval(function () {
    if (!timerOn || S.finished) return;
    if (document.hidden) return;
    S.elapsed++;
    $('#tb-timer').textContent = fmtTime(S.elapsed);
    if (S.elapsed % 5 === 0) save();
  }, 1000);

  /* ---------------- Titelbildschirm ---------------- */
  function showTitle() {
    timerOn = false;
    BO.sfx.stopDrone();
    BO.bg.jumpPower(0.02);
    var b = $('#title-buttons');
    b.innerHTML = '';
    if (BO.Store.hasSave()) {
      var cont = document.createElement('button');
      cont.className = 'btn big'; cont.textContent = 'Fortsetzen';
      cont.onclick = function () { BO.sfx.unlock(); BO.sfx.click(); continueGame(); };
      b.appendChild(cont);
    }
    var nw = document.createElement('button');
    nw.className = 'btn big' + (BO.Store.hasSave() ? ' ghost' : ''); nw.textContent = 'Neues Spiel';
    nw.onclick = function () {
      BO.sfx.unlock(); BO.sfx.click();
      if (BO.Store.hasSave()) {
        BO.ui.confirm('Neues Spiel?', 'Dein bisheriger Fortschritt wird dabei gelöscht.', 'Neu starten', function () { BO.Store.reset(); S = BO.Store.state; newGame(); }, true);
      } else newGame();
    };
    b.appendChild(nw);
    var help = document.createElement('button');
    help.className = 'btn ghost'; help.textContent = 'Spielanleitung';
    help.onclick = function () { BO.sfx.unlock(); BO.sfx.click(); showHelp(); };
    b.appendChild(help);
    BO.ui.show('screen-title');
  }

  function newGame() {
    S.started = true;
    BO.sfx.setEnabled(S.sound);
    save();
    playIntro();
  }

  function continueGame() {
    BO.sfx.setEnabled(S.sound);
    if (S.finished) { showEnd(); return; }
    if (!S.introSeen) { playIntro(); return; }
    enterHub();
  }

  /* ---------------- Intro ---------------- */
  var introAbort = false;
  function playIntro() {
    BO.ui.show('screen-intro');
    $('#intro-skip').classList.remove('hidden');
    BO.bg.jumpPower(0.25);
    var term = $('#intro-terminal');
    term.innerHTML = '';
    introAbort = false;
    var i = 0;
    var lines = BO.story.terminal;
    function next() {
      if (introAbort) return;
      if (i >= lines.length) {
        term.innerHTML += '<span class="cur"></span>';
        setTimeout(function () { if (!introAbort) introDialog(); }, 900);
        return;
      }
      var L = lines[i++];
      var span = document.createElement('div');
      if (L[0]) span.className = L[0];
      span.textContent = L[1] || ' ';
      term.appendChild(span);
      if (L[0] === 'err') { BO.sfx.glitch(); BO.bg.setPower(Math.max(0, 0.25 - i * 0.02)); }
      else BO.sfx.type();
      if (L[1] === '>>> TOTALER BLACKOUT <<<') { BO.bg.jumpPower(0); BO.ui.flash(); BO.sfx.error(); }
      setTimeout(next, L[2]);
    }
    next();
  }
  function introDialog() {
    introAbort = true;
    $('#intro-skip').classList.add('hidden');
    BO.bg.jumpPower(0.02);
    BO.ui.say(BO.story.intro, function () {
      S.introSeen = true; save();
      enterHub();
    });
  }
  $('#intro-skip').onclick = function () { BO.sfx.click(); introDialog(); };

  /* ---------------- Netzkarte (Hub) ---------------- */
  var POS = {
    s1: [186, 239], s2: [500, 82], s3: [814, 239], s4: [694, 494], s5: [306, 494], fin: [500, 300]
  };

  var ICONS = {
    s1: '<polygon points="4,-22 -12,4 0,4 -4,22 12,-4 0,-4" />',
    s2: '<rect x="-16" y="-14" width="22" height="28" rx="2" fill="none" stroke-width="3"/><circle cx="10" cy="0" r="4" fill="none" stroke-width="3"/><path d="M-24 -7h8M-24 7h8M14 0h10" fill="none" stroke-width="3"/>',
    s3: '<circle cx="-6" cy="0" r="10" fill="none" stroke-width="3.5"/><path d="M4 0h20M16 0v8M22 0v6" fill="none" stroke-width="3.5"/>',
    s4: '<circle cx="-16" cy="10" r="5"/><circle cx="16" cy="10" r="5"/><circle cx="0" cy="-14" r="5"/><path d="M-16 10L0 -14L16 10Z" fill="none" stroke-width="2.5"/>',
    s5: '<rect x="-18" y="-18" width="16" height="16"/><rect x="2" y="-18" width="16" height="16" opacity=".6"/><rect x="-18" y="2" width="16" height="16" opacity=".6"/><rect x="2" y="2" width="16" height="16" opacity=".3"/>',
    fin: '<polygon points="0,-22 19,-11 19,11 0,22 -19,11 -19,-11" fill="none" stroke-width="3"/><circle r="7"/>'
  };

  function circuitDeco() {
    // dekorative Leiterbahnen
    var s = '', seed = 7;
    function r() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 26; i++) {
      var x = r() * 1000, y = r() * 620, len = 40 + r() * 120, dir = r() < 0.5;
      var x2 = dir ? x + len : x, y2 = dir ? y : y + len;
      var x3 = x2 + (r() < 0.5 ? 30 : -30), y3 = y2 + 30;
      s += '<path d="M' + x + ' ' + y + ' L' + x2 + ' ' + y2 + ' L' + x3 + ' ' + y3 + '" stroke="rgba(61,224,255,.07)" stroke-width="2" fill="none"/>' +
        '<circle cx="' + x3 + '" cy="' + y3 + '" r="3" fill="rgba(61,224,255,.12)"/>';
    }
    return s;
  }

  function renderHub() {
    var svg = $('#hub-map');
    var html = '<defs><filter id="hglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    html += circuitDeco();

    // Verbindungen
    function link(a, b, on, col) {
      var A = POS[a], B = POS[b];
      return '<line class="link ' + (on ? 'on' : 'off') + '" x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" ' +
        (on ? 'stroke="' + col + '" filter="url(#hglow)"' : '') + '/>';
    }
    for (var i = 0; i < 4; i++) html += link(ORDER[i], ORDER[i + 1], S.solved[ORDER[i]], BO.puzzles[ORDER[i]].color);
    ORDER.forEach(function (id) { html += link(id, 'fin', S.solved[id], BO.puzzles[id].color); });

    // Knoten
    ORDER.concat(['fin']).forEach(function (id) {
      var P = BO.puzzles[id], p = POS[id];
      var unlocked = isUnlocked(id), solved = !!S.solved[id];
      var cls = solved ? 'solved' : unlocked ? 'available' : 'locked';
      var col = unlocked || solved ? P.color : '#3a4258';
      var r = id === 'fin' ? 62 : 46;
      var status = solved ? 'ONLINE' : unlocked ? 'AUSFALL · BEREIT' : 'GESPERRT';
      var shape = id === 'fin'
        ? '<polygon class="ring" points="' + hexPts(r) + '" stroke="' + col + '"' + (solved ? ' style="fill:rgba(61,224,255,.18)"' : '') + '/>'
        : '<circle class="ring" r="' + r + '" stroke="' + col + '"' + (solved ? ' style="fill:' + hexA(P.color, 0.16) + '"' : '') + '/>';
      html += '<g class="node ' + cls + (selected === id ? ' sel' : '') + '" data-id="' + id + '" transform="translate(' + p[0] + ' ' + p[1] + ')">' +
        (cls === 'available' ? (id === 'fin' ? '<polygon class="pulse" points="' + hexPts(r) + '" fill="none" stroke="' + col + '" stroke-width="2"/>' : '<circle class="pulse" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="2"/>') : '') +
        (selected === id ? '<circle r="' + (r + 12) + '" fill="none" stroke="' + col + '" stroke-width="1" stroke-dasharray="3 5" opacity=".8"/>' : '') +
        shape +
        '<g fill="' + col + '" stroke="' + col + '" ' + (solved || unlocked ? 'filter="url(#hglow)"' : '') + '>' + ICONS[id] + '</g>' +
        (!unlocked ? '<g transform="translate(' + (r * 0.68) + ' ' + (-r * 0.68) + ')"><circle r="12" fill="#0a0f1f" stroke="#55607a"/><rect x="-5" y="-2" width="10" height="8" fill="#55607a"/><path d="M-3 -2v-3a3 3 0 0 1 6 0v3" stroke="#55607a" fill="none" stroke-width="1.8"/></g>' : '') +
        '<text class="label" y="' + (r + 26) + '">' + esc(P.name.toUpperCase()) + '</text>' +
        '<text class="sub" y="' + (r + 43) + '" style="fill:' + (solved ? P.color : unlocked ? '#ff8a9e' : '#55607a') + '">' + status + '</text>' +
        '</g>';
    });
    svg.innerHTML = html;

    svg.querySelectorAll('.node').forEach(function (n) {
      n.addEventListener('click', function () {
        var id = n.getAttribute('data-id');
        BO.sfx.click();
        selected = id;
        renderHub();
        renderHubInfo();
      });
      n.addEventListener('dblclick', function () {
        var id = n.getAttribute('data-id');
        if (isUnlocked(id)) openSector(id);
      });
      n.addEventListener('mouseenter', function () { if (!n.classList.contains('locked')) BO.sfx.hover(); });
    });
  }

  function hexPts(r) {
    var pts = [];
    for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i - Math.PI / 2; pts.push((Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1)); }
    return pts.join(' ');
  }
  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function renderHubInfo() {
    var box = $('#hub-info');
    var id = selected;
    var P = BO.puzzles[id];
    var unlocked = isUnlocked(id), solved = !!S.solved[id];
    box.style.setProperty('--accent', P.color);
    var lastSolved = null;
    ORDER.forEach(function (o) { if (S.solved[o]) lastSolved = o; });
    var aria = !lastSolved ? 'Beginne beim Energiekern links oben. Klick auf einen Sektor, um ihn auszuwählen.' : BO.story.hubComments[lastSolved];
    if (S.solved.fin) aria = 'Das Netz läuft wieder. Du kannst dir alle Sektoren noch einmal ansehen.';

    box.innerHTML =
      '<div class="side-char"><div class="av">' + BO.avatar('aria') + '</div><div><div class="nm" style="color:#3de0ff;text-shadow:0 0 10px #3de0ff">ARIA</div><div class="rl">' + esc(aria) + '</div></div></div>' +
      '<div class="tag">Sektor ' + (id === 'fin' ? 'Zentrum' : (ORDER.indexOf(id) + 1) + ' / 5') + ' · Thema: ' + esc(P.topic) + '</div>' +
      '<h2 style="color:' + P.color + ';text-shadow:0 0 12px ' + P.color + '">' + esc(P.name) + '</h2>' +
      '<p>' + P.blurb + '</p>' +
      '<div class="status-line" style="color:' + (solved ? P.color : unlocked ? '#ff8a9e' : '#7d8db0') + '">' +
      (solved ? '✔ Repariert' + (P.fragment ? ' · Fragment: ' + P.fragment : '') : unlocked ? '● Systemausfall – deine Hilfe wird gebraucht' : '🔒 Noch ohne Strom. Repariere zuerst den vorherigen Sektor.') + '</div>' +
      (unlocked ? '<button class="btn" id="btn-enter" style="--c:' + P.color + '">' + (solved ? 'Erneut besuchen' : 'Sektor betreten') + ' ▸</button>' : '');
    var b = $('#btn-enter');
    if (b) b.onclick = function () { BO.sfx.click(); openSector(id); };
  }

  function enterHub() {
    current = null;
    startTimer();
    $('#tb-title').innerHTML = '<b>Netzkarte</b>';
    $('#topbar').style.setProperty('--accent', '#3de0ff');
    if (!selected || !isUnlocked(selected)) {
      selected = ORDER.filter(function (id) { return !S.solved[id]; })[0] || 'fin';
    }
    // nächsten offenen Sektor vorauswählen
    var next = ORDER.filter(function (id) { return !S.solved[id]; })[0];
    if (next && S.solved[selected]) selected = next;
    if (!next && !S.solved.fin) selected = 'fin';
    updatePower();
    updateFragments();
    renderHub();
    renderHubInfo();
    BO.ui.show('screen-hub');
  }

  /* ---------------- Sektor ---------------- */
  function hintState(id) {
    var st = S.steps[id] || 0;
    var h = S.hints[id];
    if (!h || h.step !== st) { h = S.hints[id] = { step: st, used: 0 }; }
    return h;
  }

  function renderSide() {
    var P = BO.puzzles[current];
    var ch = BO.chars[P.char];
    var step = S.steps[current] || 0;
    var solved = !!S.solved[current];
    $('#side-char').innerHTML = '<div class="av">' + BO.avatar(P.char) + '</div><div><div class="nm">' + esc(ch.name) + '</div><div class="rl">' + esc(ch.role) + '</div>' +
      '<button class="btn ghost small talk" id="btn-talk">Nochmal sprechen</button></div>';
    $('#btn-talk').onclick = function () { BO.sfx.click(); BO.ui.say(P.intro, null, { dim: false }); };
    $('#side-task').innerHTML = solved ? 'Dieser Sektor ist repariert. Danke, Ping!' : P.task(step);
    var stepsHtml = '';
    for (var i = 0; i < P.steps; i++) stepsHtml += '<span class="st ' + (solved || i < step ? 'done' : i === step ? 'cur' : '') + '"></span>';
    $('#side-steps').innerHTML = P.steps > 1 ? stepsHtml : '';
    renderHints();
  }

  function renderHints() {
    var P = BO.puzzles[current];
    var box = $('#hints'), btn = $('#btn-hint');
    if (S.solved[current]) { box.innerHTML = '<div class="none">Keine Hinweise mehr nötig.</div>'; btn.classList.add('hidden'); return; }
    btn.classList.remove('hidden');
    var h = hintState(current);
    var list = P.hints(S.steps[current] || 0);
    var html = '';
    for (var i = 0; i < h.used && i < list.length; i++) {
      html += '<div class="hint"><span class="hn">HINWEIS ' + (i + 1) + (i === list.length - 1 ? ' · LÖSUNG' : '') + '</span>' + list[i] + '</div>';
    }
    box.innerHTML = html || '<div class="none">Kommst du nicht weiter? Hol dir einen Hinweis. Der letzte Hinweis verrät die Lösung.</div>';
    btn.disabled = h.used >= list.length;
    btn.textContent = h.used >= list.length ? 'Alle Hinweise genutzt' : 'Hinweis anfordern (' + (h.used + 1) + '/' + list.length + ')';
  }

  $('#btn-hint').onclick = function () {
    if (!current) return;
    var P = BO.puzzles[current];
    var h = hintState(current);
    var list = P.hints(S.steps[current] || 0);
    if (h.used >= list.length) return;
    var reveal = function () {
      h.used++; S.hintsTotal++; save();
      BO.sfx.good();
      renderHints();
      var hb = $('#hints'); hb.lastElementChild && hb.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    if (h.used === list.length - 1) {
      BO.ui.confirm('Lösung anzeigen?', 'Der letzte Hinweis verrät die komplette Lösung für diesen Schritt. Sicher?', 'Lösung zeigen', reveal);
    } else reveal();
  };

  $('#btn-back').onclick = function () { BO.sfx.click(); leaveSector(); enterHub(); };

  function leaveSector() {
    if (current && BO.puzzles[current].unmount) BO.puzzles[current].unmount();
    $('#puzzle').innerHTML = '';
  }

  function makeCtx(id) {
    var P = BO.puzzles[id];
    return {
      get step() { return S.steps[id] || 0; },
      setStep: function (n) {
        S.steps[id] = n; save();
        renderSide();
      },
      solve: function () { solveSector(id); },
      sfx: BO.sfx, ui: BO.ui, color: P.color,
      // Hilfsfunktion: Statuszeile
      msg: function (el, text, kind) { el.className = 'pz-msg ' + (kind || ''); el.innerHTML = text; }
    };
  }

  function openSector(id) {
    leaveSector();
    current = id;
    var P = BO.puzzles[id];
    var sec = $('#screen-sector');
    sec.style.setProperty('--accent', P.color);
    $('#topbar').style.setProperty('--accent', P.color);
    $('#tb-title').innerHTML = 'Sektor · <b>' + esc(P.name) + '</b>';
    renderSide();
    BO.ui.show('screen-sector');
    if (S.solved[id]) { showSolvedCard(id); return; }
    P.mount($('#puzzle'), makeCtx(id));
    if (!S.introDone[id]) {
      setTimeout(function () {
        BO.ui.say(P.intro, function () { S.introDone[id] = true; save(); }, { dim: true });
      }, 450);
    }
  }

  function solveSector(id) {
    var P = BO.puzzles[id];
    if (S.solved[id]) return;
    S.solved[id] = true;
    save();
    if (id === 'fin') return; // Finale steuert sich selbst
    BO.sfx.powerUp();
    BO.ui.flash();
    updatePower();
    updateFragments();
    BO.ui.toast('Fragment ' + (ORDER.indexOf(id) + 1) + '/5 erhalten: <b>' + P.fragment + '</b>', P.color);
    setTimeout(function () {
      BO.ui.say(P.outro, function () {
        renderSide();
        showSolvedCard(id);
      }, { dim: true });
    }, 900);
  }

  function showSolvedCard(id) {
    var P = BO.puzzles[id];
    if (P.unmount) P.unmount();
    var el = $('#puzzle');
    el.innerHTML =
      '<div class="solved-card">' +
      '<div class="title-kicker">// SEKTOR STATUS: <span class="ok">ONLINE</span></div>' +
      '<h2>' + esc(P.name) + ' repariert</h2>' +
      (P.fragment ? '<p>Neustart-Fragment ' + (ORDER.indexOf(id) + 1) + ' von 5:</p><div class="frag-big">' + P.fragment + '</div>' : '') +
      '<div class="knowledge"><h4>📖 Wissensarchiv · ' + esc(P.knowledge.title) + '</h4>' + P.knowledge.html + '</div>' +
      '<button class="btn" id="btn-solved-back">Zur Netzkarte ▸</button></div>';
    $('#btn-solved-back').onclick = function () { BO.sfx.click(); leaveSector(); enterHub(); };
  }

  /* ---------------- Ende ---------------- */
  BO.finishGame = function () {
    S.finished = true;
    S.solved.fin = true;
    save();
    updatePower();
    showEnd();
  };

  function showEnd() {
    timerOn = false;
    BO.bg.jumpPower(1);
    if (S.sound) BO.sfx.startDrone();
    BO.sfx.setDronePower(1);
    $('#end-text').textContent = BO.story.endText;
    var rank = S.hintsTotal === 0 ? 'Netz-Legende' : S.hintsTotal <= 3 ? 'Cyber-Ingenieur:in' : S.hintsTotal <= 8 ? 'Systemretter:in' : 'Mutiges Datenpaket';
    $('#end-stats').innerHTML =
      '<div class="stat"><div class="v">' + fmtTime(S.elapsed) + '</div><div class="k">Spielzeit</div></div>' +
      '<div class="stat"><div class="v">' + S.hintsTotal + '</div><div class="k">Hinweise genutzt</div></div>' +
      '<div class="stat"><div class="v" style="font-size:18px;line-height:31px">' + rank + '</div><div class="k">Dein Titel</div></div>';
    $('#end-credits').innerHTML = 'Ein MINT-Spiel von <b>[Team-Namen eintragen]</b><br>Hochschule Heilbronn · MINT-Spiele entwickeln · WS 2026/27';
    BO.ui.show('screen-end');
  }
  $('#btn-finish').onclick = function () {
    BO.sfx.click();
    BO.ui.confirm('Spiel beenden?', 'Der komplette Spielstand (inkl. Cookies) wird gelöscht und das Spiel startet wieder vom Anfang.', 'Beenden & zurücksetzen', resetGame, true);
  };
  $('#btn-archive-end').onclick = function () { BO.sfx.click(); showArchive(); };

  var resetting = false;
  function resetGame() {
    resetting = true;
    timerOn = false;
    BO.sfx.stopDrone();
    BO.Store.reset();
    location.reload();
  }

  /* ---------------- Menü ---------------- */
  function showHelp() {
    BO.ui.modal(
      '<h2>Spielanleitung</h2>' +
      '<p>Nach einem gewaltigen Sonnensturm ist der Cyberspace in Dunkelheit versunken. Du bist <b>Ping</b>, ein kleines Datenpaket – und das Einzige, das sich noch bewegen kann.</p>' +
      '<ul>' +
      '<li>Auf der <b>Netzkarte</b> wählst du einen Sektor aus. Sektoren werden nacheinander freigeschaltet.</li>' +
      '<li>In jedem Sektor wartet ein <b>MINT-Rätsel</b> (Binärzahlen, Logikgatter, Verschlüsselung, Netzwerke, Farbcodes).</li>' +
      '<li>Für jedes gelöste Rätsel bekommst du ein <b>Neustart-Fragment</b>. Mit allen fünf startest du im Zentrum den KERNEL neu.</li>' +
      '<li>Kommst du nicht weiter, nutze die <b>Lösungshilfen</b> links. Es gibt pro Schritt drei Stufen – die letzte verrät die Lösung.</li>' +
      '<li>Dialoge schaltest du per Klick, <b>Leertaste</b> oder <b>Enter</b> weiter.</li>' +
      '<li>Dein Fortschritt wird automatisch gespeichert (Cookie). Über <b>Menü → Spiel beenden</b> wird alles gelöscht.</li>' +
      '</ul><p>Tipp: Papier und Stift helfen!</p>' +
      '<div class="row"><button class="btn" data-x>Verstanden</button></div>',
      function (b) { b.querySelector('[data-x]').onclick = function () { BO.sfx.click(); BO.ui.closeModal(); }; });
  }

  function showArchive() {
    var items = ORDER.concat(['fin']).filter(function (id) { return S.solved[id]; }).map(function (id) {
      var P = BO.puzzles[id];
      return '<div class="knowledge" style="--accent:' + P.color + ';margin-bottom:12px"><h4 style="color:' + P.color + '">' + esc(P.knowledge.title) + '</h4>' + P.knowledge.html + '</div>';
    }).join('');
    BO.ui.modal('<h2>📖 Wissensarchiv</h2>' + (items || '<p>Noch leer. Repariere Sektoren, um Einträge freizuschalten.</p>') +
      '<div class="row"><button class="btn" data-x>Schließen</button></div>',
      function (b) { b.querySelector('[data-x]').onclick = function () { BO.sfx.click(); BO.ui.closeModal(); }; });
  }

  $('#btn-menu').onclick = function () {
    BO.sfx.click();
    BO.ui.modal(
      '<h2>Menü</h2><div class="menu-list">' +
      '<button class="btn" data-a="resume">▸ Weiterspielen</button>' +
      '<button class="btn ghost" data-a="help">Spielanleitung</button>' +
      '<button class="btn ghost" data-a="archive">Wissensarchiv</button>' +
      '<button class="btn ghost" data-a="sound">Ton: ' + (S.sound ? 'AN' : 'AUS') + '</button>' +
      '<button class="btn ghost" data-a="title">Zum Titelbildschirm</button>' +
      '<button class="btn danger" data-a="reset">Spiel beenden &amp; zurücksetzen</button>' +
      '</div>',
      function (b) {
        b.querySelectorAll('[data-a]').forEach(function (btn) {
          btn.onclick = function () {
            BO.sfx.click();
            var a = btn.getAttribute('data-a');
            if (a === 'resume') BO.ui.closeModal();
            if (a === 'help') showHelp();
            if (a === 'archive') showArchive();
            if (a === 'sound') { setSound(!S.sound); btn.textContent = 'Ton: ' + (S.sound ? 'AN' : 'AUS'); }
            if (a === 'title') { BO.ui.closeModal(); save(); leaveSector(); current = null; showTitle(); }
            if (a === 'reset') {
              BO.ui.confirm('Spiel beenden?', 'Der komplette Spielstand (inkl. Cookies) wird gelöscht und das Spiel startet wieder vom Anfang.', 'Beenden & zurücksetzen', resetGame, true);
            }
          };
        });
      });
  };
  $('#btn-sound').onclick = function () { BO.sfx.unlock(); setSound(!S.sound); BO.sfx.click(); };

  // Esc schließt Modals
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') BO.ui.closeModal(); });
  window.addEventListener('beforeunload', function () { if (!resetting && S && S.started) save(); });

  /* ---------------- Start ---------------- */
  BO.Store.load();
  S = BO.Store.state;
  BO.sfx.setEnabled(S.sound);
  BO.bg.init();
  updateSoundBtn();
  updateFragments();
  $('#tb-timer').textContent = fmtTime(S.elapsed);
  updatePower(true);
  showTitle();

  // Für Tests/Debugging
  BO._debug = { state: function () { return S; }, open: openSector, hub: enterHub };
})(window.BO);
