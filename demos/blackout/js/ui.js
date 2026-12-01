/* =========================================================
   UI-Helfer: Bildschirme, Dialoge, Modals, Toasts
   ========================================================= */
(function (BO) {
  'use strict';

  function $(sel) { return document.querySelector(sel); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // Text mit *Hervorhebung* in Segmente zerlegen
  function segments(text) {
    var out = [], parts = String(text).split('*');
    parts.forEach(function (p, i) { if (p) out.push({ t: p, em: i % 2 === 1 }); });
    return out;
  }
  function renderSegs(segs, n) {
    var html = '', left = n;
    for (var i = 0; i < segs.length && left > 0; i++) {
      var s = segs[i].t.slice(0, left);
      left -= s.length;
      html += segs[i].em ? '<em>' + esc(s) + '</em>' : esc(s);
    }
    return html;
  }

  var dlg = { lines: [], i: 0, typing: false, timer: null, n: 0, segs: [], len: 0, done: null };

  function showLine() {
    var L = dlg.lines[dlg.i];
    var ch = BO.chars[L.who] || BO.chars.system;
    var box = $('#dialogue .dlg-box');
    box.style.setProperty('--dc', ch.color);
    box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
    $('#dlg-avatar').innerHTML = BO.avatar(L.who);
    $('#dlg-name').textContent = ch.name;
    dlg.segs = segments(L.text);
    dlg.len = dlg.segs.reduce(function (a, s) { return a + s.t.length; }, 0);
    dlg.n = 0; dlg.typing = true;
    $('#dlg-next').style.visibility = 'hidden';
    clearInterval(dlg.timer);
    dlg.timer = setInterval(function () {
      dlg.n += 2;
      if (dlg.n % 4 === 0) BO.sfx.type();
      if (dlg.n >= dlg.len) { dlg.n = dlg.len; finishTyping(); }
      $('#dlg-text').innerHTML = renderSegs(dlg.segs, dlg.n);
    }, 22);
  }
  function finishTyping() {
    clearInterval(dlg.timer);
    dlg.typing = false;
    $('#dlg-text').innerHTML = renderSegs(dlg.segs, dlg.len);
    $('#dlg-next').style.visibility = 'visible';
  }
  function advance() {
    if (!dlg.lines.length) return;
    if (dlg.typing) { finishTyping(); return; }
    BO.sfx.click();
    dlg.i++;
    if (dlg.i >= dlg.lines.length) {
      $('#dialogue').classList.add('hidden');
      var cb = dlg.done; dlg.lines = []; dlg.done = null;
      if (cb) cb();
    } else showLine();
  }

  BO.ui = {
    $: $, esc: esc,

    show: function (id) {
      document.querySelectorAll('.screen').forEach(function (s) {
        if (s.id === id) return;
        s.classList.remove('visible');
        s.classList.remove('active');
      });
      var el = document.getElementById(id);
      el.classList.add('active');
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('visible'); }); });
      $('#topbar').classList.toggle('hidden', !(id === 'screen-hub' || id === 'screen-sector'));
    },

    /** Dialogsequenz abspielen. lines: [{who, text}] */
    say: function (lines, done, opts) {
      if (!lines || !lines.length) { if (done) done(); return; }
      opts = opts || {};
      dlg.lines = lines; dlg.i = 0; dlg.done = done;
      var d = $('#dialogue');
      d.classList.remove('hidden');
      d.classList.toggle('dim-all', opts.dim !== false);
      showLine();
    },
    isTalking: function () { return dlg.lines.length > 0; },

    toast: function (text, color) {
      var t = document.createElement('div');
      t.className = 'toast';
      if (color) t.style.setProperty('--tc', color);
      t.innerHTML = text;
      $('#toasts').appendChild(t);
      setTimeout(function () { t.remove(); }, 3800);
    },

    flash: function () {
      var f = $('#flash');
      f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    },

    modal: function (html, onMount) {
      $('#modal-box').innerHTML = html;
      $('#modal').classList.remove('hidden');
      if (onMount) onMount($('#modal-box'));
    },
    closeModal: function () { $('#modal').classList.add('hidden'); $('#modal-box').innerHTML = ''; },

    confirm: function (title, text, yesLabel, onYes, danger) {
      BO.ui.modal(
        '<h2>' + esc(title) + '</h2><p>' + text + '</p>' +
        '<div class="row"><button class="btn ghost" data-act="no">Abbrechen</button>' +
        '<button class="btn ' + (danger ? 'danger' : '') + '" data-act="yes">' + esc(yesLabel) + '</button></div>',
        function (box) {
          box.querySelector('[data-act=no]').onclick = function () { BO.sfx.click(); BO.ui.closeModal(); };
          box.querySelector('[data-act=yes]').onclick = function () { BO.sfx.click(); BO.ui.closeModal(); onYes(); };
        });
    },

    shake: function (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  };

  // Dialog per Klick oder Tastatur weiterschalten
  document.addEventListener('DOMContentLoaded', function () {
    $('#dialogue').addEventListener('click', advance);
    document.addEventListener('keydown', function (e) {
      if (!dlg.lines.length) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); advance(); }
    });
    $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal') BO.ui.closeModal(); });
  });
})(window.BO);
