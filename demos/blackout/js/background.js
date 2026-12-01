/* =========================================================
   Animierter Hintergrund: Cyberspace-Stadt mit Raster-Boden.
   Je mehr Sektoren repariert sind, desto heller leuchtet sie.
   ========================================================= */
(function (BO) {
  'use strict';

  var cv, cx, W = 0, H = 0, DPR = 1;
  var power = 0, target = 0, t0 = 0;
  var layers = [], particles = [], stars = [];
  var flashT = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function buildCity() {
    layers = [];
    var cfg = [
      { hMin: 0.08, hMax: 0.22, wMin: 30, wMax: 70, col: [14, 20, 42], par: 0.2 },
      { hMin: 0.12, hMax: 0.34, wMin: 40, wMax: 95, col: [10, 14, 30], par: 0.45 },
      { hMin: 0.06, hMax: 0.2, wMin: 50, wMax: 120, col: [6, 9, 20], par: 0.8 }
    ];
    var horizon = H * 0.64;
    cfg.forEach(function (c, li) {
      var x = -40, blds = [];
      while (x < W + 40) {
        var bw = rand(c.wMin, c.wMax);
        var bh = H * rand(c.hMin, c.hMax);
        var b = { x: x, w: bw, h: bh, y: horizon - bh, wins: [], antenna: Math.random() < 0.25, hue: Math.random() < 0.5 ? 'c' : 'm' };
        var cols = Math.max(1, Math.floor((bw - 8) / 9));
        var rows = Math.max(1, Math.floor((bh - 10) / 12));
        for (var r = 0; r < rows; r++) {
          for (var k = 0; k < cols; k++) {
            if (Math.random() < 0.45) b.wins.push({ x: 5 + k * 9, y: 8 + r * 12, th: Math.random(), f: Math.random() < 0.06 });
          }
        }
        blds.push(b);
        x += bw + rand(2, 14);
      }
      layers.push({ c: c, blds: blds, li: li });
    });
  }

  function buildParticles() {
    particles = [];
    var n = Math.min(90, Math.floor(W * H / 16000));
    for (var i = 0; i < n; i++) {
      particles.push({ x: rand(0, W), y: rand(0, H), v: rand(6, 22), ch: Math.random() < 0.5 ? '0' : '1', s: rand(10, 16), a: rand(0.1, 0.5) });
    }
    stars = [];
    for (var j = 0; j < 120; j++) stars.push({ x: rand(0, W), y: rand(0, H * 0.6), r: rand(0.4, 1.4), p: rand(0, 6.28) });
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildCity(); buildParticles();
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function mixCol(a, b, t) { return 'rgb(' + Math.round(lerp(a[0], b[0], t)) + ',' + Math.round(lerp(a[1], b[1], t)) + ',' + Math.round(lerp(a[2], b[2], t)) + ')'; }

  function frame(ts) {
    var t = (ts - t0) / 1000;
    power += (target - power) * 0.02;
    var p = power;
    // Flackern im Blackout
    var flick = 1;
    if (p < 0.95 && Math.random() < 0.012 * (1 - p)) flashT = 0.12;
    if (flashT > 0) { flashT -= 0.016; flick = 0.4 + Math.random() * 0.4; }

    var horizon = H * 0.64;

    // Himmel
    var sky = cx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#020309');
    sky.addColorStop(0.7, mixCol([5, 7, 16], [16, 8, 40], p));
    sky.addColorStop(1, mixCol([8, 10, 20], [70, 20, 90], p));
    cx.fillStyle = sky; cx.fillRect(0, 0, W, horizon);

    // Sterne / ferne Datenpunkte
    stars.forEach(function (s) {
      var a = (0.25 + 0.25 * Math.sin(t * 1.5 + s.p)) * (0.4 + p * 0.6);
      cx.fillStyle = 'rgba(180,220,255,' + a.toFixed(3) + ')';
      cx.fillRect(s.x, s.y, s.r, s.r);
    });

    // Sonne/Kern am Horizont (wird mit Strom sichtbar)
    if (p > 0.02) {
      var g = cx.createRadialGradient(W / 2, horizon, 10, W / 2, horizon, W * 0.45);
      g.addColorStop(0, 'rgba(255,79,216,' + (0.45 * p * flick).toFixed(3) + ')');
      g.addColorStop(0.35, 'rgba(61,224,255,' + (0.18 * p * flick).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      cx.fillStyle = g; cx.fillRect(0, 0, W, horizon);
    }

    // Skyline-Schichten
    layers.forEach(function (L) {
      var drift = Math.sin(t * 0.05) * 20 * L.c.par;
      L.blds.forEach(function (b) {
        var bx = b.x + drift;
        cx.fillStyle = 'rgb(' + L.c.col.join(',') + ')';
        cx.fillRect(bx, b.y, b.w, b.h);
        // Kante leuchtet bei Strom
        if (p > 0.05) {
          cx.fillStyle = b.hue === 'c' ? 'rgba(61,224,255,' + (0.5 * p * flick).toFixed(3) + ')' : 'rgba(255,79,216,' + (0.45 * p * flick).toFixed(3) + ')';
          cx.fillRect(bx, b.y, b.w, 1.5);
        }
        if (b.antenna) {
          cx.fillStyle = 'rgb(' + L.c.col.join(',') + ')';
          cx.fillRect(bx + b.w / 2 - 1, b.y - 18, 2, 18);
          var on = p > 0.1 ? (Math.sin(t * 3 + b.x) > 0 ? 1 : 0.2) : (Math.random() < 0.02 ? 1 : 0);
          cx.fillStyle = 'rgba(255,68,102,' + (on * 0.9).toFixed(2) + ')';
          cx.fillRect(bx + b.w / 2 - 2, b.y - 21, 4, 4);
        }
        // Fenster
        for (var i = 0; i < b.wins.length; i++) {
          var w = b.wins[i];
          var lit = p > w.th * 0.98 + 0.01;
          if (!lit && !(w.f && Math.random() < 0.004)) continue;
          var a = (L.li === 2 ? 0.75 : 0.5) * flick * (w.f ? (0.5 + 0.5 * Math.sin(t * 7 + i)) : 1);
          cx.fillStyle = (b.hue === 'c' ? 'rgba(120,230,255,' : 'rgba(255,140,230,') + a.toFixed(3) + ')';
          cx.fillRect(bx + w.x, b.y + w.y, 4, 5);
        }
      });
    });

    // Boden
    var floorG = cx.createLinearGradient(0, horizon, 0, H);
    floorG.addColorStop(0, mixCol([6, 8, 18], [24, 10, 44], p));
    floorG.addColorStop(1, '#020308');
    cx.fillStyle = floorG; cx.fillRect(0, horizon, W, H - horizon);

    // Perspektiv-Raster
    var gridA = (0.08 + 0.42 * p) * flick;
    cx.strokeStyle = 'rgba(61,224,255,' + gridA.toFixed(3) + ')';
    cx.lineWidth = 1;
    cx.beginPath();
    var vx = W / 2;
    for (var k = -24; k <= 24; k++) {
      cx.moveTo(vx + k * 18, horizon);
      cx.lineTo(vx + k * W * 0.16, H);
    }
    var speed = 0.15 + p * 0.35;
    var off = (t * speed) % 1;
    for (var r = 0; r < 18; r++) {
      var z = (r + off) / 18;
      var y = horizon + (H - horizon) * Math.pow(z, 2.2);
      cx.moveTo(0, y); cx.lineTo(W, y);
    }
    cx.stroke();
    // Horizontlinie
    cx.fillStyle = 'rgba(255,79,216,' + ((0.15 + 0.7 * p) * flick).toFixed(3) + ')';
    cx.fillRect(0, horizon - 1, W, 2);

    // Schwebende Bits
    cx.font = '12px monospace';
    particles.forEach(function (q) {
      q.y -= q.v * 0.016 * (0.3 + p);
      if (q.y < -20) { q.y = H + 10; q.x = rand(0, W); }
      if (Math.random() < 0.003) q.ch = q.ch === '0' ? '1' : '0';
      cx.fillStyle = 'rgba(61,224,255,' + (q.a * (0.25 + 0.75 * p)).toFixed(3) + ')';
      cx.font = q.s + 'px monospace';
      cx.fillText(q.ch, q.x, q.y);
    });

    requestAnimationFrame(frame);
  }

  BO.bg = {
    init: function () {
      cv = document.getElementById('bg');
      cx = cv.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
      t0 = performance.now();
      requestAnimationFrame(frame);
    },
    setPower: function (v) { target = Math.max(0, Math.min(1, v)); },
    jumpPower: function (v) { target = power = v; }
  };
})(window.BO);
