/* =========================================================
   Speicherstand: Cookies (+ localStorage als Ausweichlösung,
   z. B. wenn das Spiel lokal über file:// geöffnet wird,
   wo Chrome keine Cookies erlaubt).
   ========================================================= */
window.BO = window.BO || {};

(function (BO) {
  'use strict';

  BO.GAME_ID = 'blackout';
  var COOKIE = BO.GAME_ID + '_save';
  var LS_KEY = BO.GAME_ID + '_save';

  // Cookie-Pfad = erstes Pfadsegment (z. B. "/blackout/"), damit der
  // Spielstand nur zu diesem Spiel gehört. Domain-unabhängig.
  function cookiePath() {
    var seg = location.pathname.split('/').filter(Boolean)[0];
    if (!seg || /\.html?$/i.test(seg)) return '/';
    return '/' + seg + '/';
  }

  function defaultState() {
    return {
      version: 1,
      started: false,
      introSeen: false,
      elapsed: 0,          // Spielzeit in Sekunden
      solved: {},          // { s1: true, ... }
      steps: {},           // Teilfortschritt je Sektor
      hints: {},           // genutzte Hinweise je Sektor (für aktuellen Schritt)
      hintsTotal: 0,
      introDone: {},       // Sektor-Intro schon gesehen?
      finished: false,
      sound: true
    };
  }

  function readCookie() {
    var parts = document.cookie ? document.cookie.split('; ') : [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.indexOf(COOKIE + '=') === 0) {
        try { return JSON.parse(decodeURIComponent(p.slice(COOKIE.length + 1))); } catch (e) { return null; }
      }
    }
    return null;
  }

  function writeCookie(obj) {
    try {
      var v = encodeURIComponent(JSON.stringify(obj));
      document.cookie = COOKIE + '=' + v + '; max-age=' + (60 * 60 * 24 * 365) + '; path=' + cookiePath() + '; SameSite=Lax';
    } catch (e) { /* ignorieren */ }
  }

  function deleteCookie() {
    var paths = [cookiePath(), '/'];
    paths.forEach(function (p) {
      document.cookie = COOKIE + '=; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=' + p + '; SameSite=Lax';
    });
  }

  function readLS() {
    try { var s = localStorage.getItem(LS_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }
  function writeLS(obj) { try { localStorage.setItem(LS_KEY, JSON.stringify(obj)); } catch (e) { /* ignorieren */ } }
  function deleteLS() { try { localStorage.removeItem(LS_KEY); } catch (e) { /* ignorieren */ } }

  function merge(base, saved) {
    if (!saved || typeof saved !== 'object') return base;
    Object.keys(base).forEach(function (k) { if (saved[k] !== undefined) base[k] = saved[k]; });
    return base;
  }

  BO.Store = {
    state: defaultState(),

    load: function () {
      var saved = readCookie() || readLS();
      this.state = merge(defaultState(), saved);
      return this.state;
    },

    save: function () {
      writeCookie(this.state);
      writeLS(this.state);
    },

    hasSave: function () {
      var s = readCookie() || readLS();
      return !!(s && s.started);
    },

    /** Setzt das Spiel vollständig in den Anfangszustand zurück. */
    reset: function () {
      var sound = this.state.sound;
      deleteCookie();
      deleteLS();
      this.state = defaultState();
      this.state.sound = sound;
    }
  };
})(window.BO);
