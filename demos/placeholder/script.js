// Platzhalter-Demo: zeigt den Projektnamen (aus dem URL-Hash, nur als Text) und ein ruhiges
// "Baustellen"-Raster, das sich langsam füllt.
(function () {
  var title = document.getElementById("title");
  try {
    var name = decodeURIComponent(location.hash.slice(1)).slice(0, 80);
    if (name) title.textContent = name + ": Demo folgt";
  } catch (e) { /* ungültiger Hash – Standardtitel bleibt */ }

  var canvas = document.getElementById("bg");
  var ctx = canvas.getContext("2d");
  var cell = 22, cols, rows, cells, dpr;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(innerWidth / cell);
    rows = Math.ceil(innerHeight / cell);
    cells = new Float32Array(cols * rows);
  }
  resize();
  addEventListener("resize", resize);
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (var k = 0; k < 3; k++) cells[(Math.random() * cells.length) | 0] = 1;
    ctx.fillStyle = "#3d8bff";
    for (var i = 0; i < cells.length; i++) {
      if (cells[i] < 0.01) continue;
      cells[i] *= 0.985;
      ctx.globalAlpha = cells[i] * 0.35;
      ctx.fillRect((i % cols) * cell + 2, ((i / cols) | 0) * cell + 2, cell - 4, cell - 4);
    }
    ctx.globalAlpha = 1;
    if (!reduced) requestAnimationFrame(frame);
  }
  frame();
})();
