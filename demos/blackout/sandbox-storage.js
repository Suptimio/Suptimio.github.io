(function () {
  "use strict";

  function memoryStorage() {
    var data = new Map();
    var store = {
      key: function (i) { var keys = Array.from(data.keys()); return i >= 0 && i < keys.length ? keys[i] : null; },
      getItem: function (k) { k = String(k); return data.has(k) ? data.get(k) : null; },
      setItem: function (k, v) { data.set(String(k), String(v)); },
      removeItem: function (k) { data.delete(String(k)); },
      clear: function () { data.clear(); }
    };
    Object.defineProperty(store, "length", { get: function () { return data.size; } });
    return store;
  }

  function isBlocked(name) {
    try {
      var s = window[name];
      if (!s) return true;
      var probe = "__sandbox_probe__";
      s.setItem(probe, "1");
      s.removeItem(probe);
      return false;
    } catch (e) {
      return true;
    }
  }

  var framed = (function () { try { return window.top !== window; } catch (e) { return true; } })();

  ["localStorage", "sessionStorage"].forEach(function (name) {
    if (!framed && !isBlocked(name)) return;
    try {
      Object.defineProperty(window, name, { value: memoryStorage(), configurable: true, enumerable: true });
    } catch (e) { }
  });

  var jar = new Map();
  try {
    Object.defineProperty(document, "cookie", {
      configurable: true,
      get: function () {
        return Array.from(jar, function (entry) { return entry[0] + "=" + entry[1]; }).join("; ");
      },
      set: function (raw) {
        var parts = String(raw).split(";");
        var pair = parts.shift();
        var eq = pair.indexOf("=");
        if (eq < 1) return;
        var name = pair.slice(0, eq).trim();
        var value = pair.slice(eq + 1).trim();
        var expired = parts.some(function (p) {
          p = p.trim().toLowerCase();
          if (p.indexOf("max-age=") === 0) return Number(p.slice(8)) <= 0;
          if (p.indexOf("expires=") === 0) { var t = Date.parse(p.slice(8)); return !isNaN(t) && t <= Date.now(); }
          return false;
        });
        if (expired) jar.delete(name);
        else jar.set(name, value);
      }
    });
  } catch (e) { }
})();
