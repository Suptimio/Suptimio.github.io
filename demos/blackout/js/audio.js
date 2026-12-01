/* =========================================================
   Sound: komplett per Web Audio API synthetisiert
   (keine Audiodateien nötig).
   ========================================================= */
(function (BO) {
  'use strict';

  var ctx = null, master = null, drone = null;
  var enabled = true;

  function init() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, opts) {
    if (!enabled || !init()) return;
    opts = opts || {};
    if (ctx.state === 'suspended') ctx.resume();
    var t = ctx.currentTime + (opts.delay || 0);
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = opts.type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
    var vol = opts.vol || 0.12;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var node = g;
    if (opts.filter) {
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = opts.filter;
      g.connect(f); node = f;
    }
    o.connect(g);
    node.connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(dur, vol) {
    if (!enabled || !init()) return;
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = ctx.createBufferSource();
    var g = ctx.createGain();
    g.gain.value = vol || 0.08;
    s.buffer = buf; s.connect(g); g.connect(master); s.start();
  }

  BO.sfx = {
    unlock: function () { if (init() && ctx.state === 'suspended') ctx.resume(); },
    setEnabled: function (on) {
      enabled = on;
      if (!on) this.stopDrone();
    },
    isEnabled: function () { return enabled; },

    click:   function () { tone(880, 0.05, { type: 'square', vol: 0.05 }); },
    type:    function () { tone(1400 + Math.random() * 400, 0.02, { type: 'square', vol: 0.018 }); },
    toggle:  function (on) { tone(on ? 660 : 330, 0.08, { type: 'triangle', vol: 0.12 }); },
    hover:   function () { tone(1200, 0.03, { type: 'sine', vol: 0.03 }); },
    error:   function () { tone(160, 0.25, { type: 'sawtooth', vol: 0.12, filter: 900 }); tone(120, 0.3, { type: 'sawtooth', vol: 0.1, delay: 0.12, filter: 700 }); },
    good:    function () { tone(660, 0.1, { type: 'triangle', vol: 0.12 }); tone(990, 0.16, { type: 'triangle', vol: 0.12, delay: 0.09 }); },
    success: function () {
      [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, { type: 'triangle', vol: 0.13, delay: i * 0.09 }); });
    },
    powerUp: function () {
      tone(80, 1.4, { type: 'sawtooth', to: 880, vol: 0.09, filter: 1600 });
      tone(160, 1.4, { type: 'square', to: 1320, vol: 0.04, filter: 2200, delay: 0.1 });
    },
    glitch:  function () { noise(0.18, 0.06); },
    boot:    function () {
      tone(60, 2.8, { type: 'sawtooth', to: 440, vol: 0.12, filter: 1200 });
      [262, 330, 392, 523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.5, { type: 'triangle', vol: 0.1, delay: 1.6 + i * 0.12 }); });
    },

    startDrone: function () {
      if (!enabled || !init() || drone) return;
      var o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
      var f = ctx.createBiquadFilter(), g = ctx.createGain();
      o1.type = 'sawtooth'; o1.frequency.value = 55;
      o2.type = 'sawtooth'; o2.frequency.value = 55.6;
      f.type = 'lowpass'; f.frequency.value = 220;
      g.gain.value = 0.0001;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(master);
      o1.start(); o2.start();
      g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 2);
      drone = { o1: o1, o2: o2, g: g, f: f };
    },
    setDronePower: function (p) {
      if (!drone) return;
      drone.f.frequency.setTargetAtTime(220 + p * 500, ctx.currentTime, 0.8);
    },
    stopDrone: function () {
      if (!drone) return;
      var d = drone; drone = null;
      d.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
      setTimeout(function () { try { d.o1.stop(); d.o2.stop(); } catch (e) {} }, 1200);
    }
  };
})(window.BO);
