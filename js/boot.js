(function () {
  var root = document.documentElement;
  function read(key) {
    try { return JSON.parse(localStorage.getItem("pf:" + key)); } catch (e) { return null; }
  }
  var theme = read("theme");
  root.dataset.theme = theme === "light" || theme === "dark" ? theme : "dark";

  var accent = read("accent");
  if (typeof accent === "string" && /^#[0-9a-f]{6}$/i.test(accent)) {
    root.style.setProperty("--accent", accent);
    var r = parseInt(accent.slice(1, 3), 16) / 255;
    var g = parseInt(accent.slice(3, 5), 16) / 255;
    var b = parseInt(accent.slice(5, 7), 16) / 255;
    var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    root.style.setProperty("--on-accent", lum > 0.6 ? "#05070b" : "#ffffff");
  }

  var motion = read("motion");
  if (motion === "reduced" || motion === "full") root.dataset.motion = motion;
})();
