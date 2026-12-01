(function () {
  "use strict";

  var params = new URLSearchParams(location.hash.slice(1));
  function applyTheme(theme) {
    var light = theme === "light";
    document.body.classList.toggle("vscode-light", light);
    document.body.classList.toggle("vscode-dark", !light);
  }
  applyTheme(params.get("theme"));

  window.addEventListener("message", function (event) {
    if (event.source !== window.parent || event.source === window) return;
    var data = event.data;
    if (data && data.type === "portfolio-theme") applyTheme(data.theme);
  });

  var base = new URL("./", location.href).href;
  var panelState;
  var text = "";
  var version = 1;

  function send(message) {
    setTimeout(function () {
      window.dispatchEvent(new MessageEvent("message", { data: message }));
    }, 0);
  }

  function loadSample() {
    return fetch("./sample.md")
      .then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); })
      .catch(function () { return "# ViewLive\n\nDas Beispieldokument konnte nicht geladen werden. Schreib einfach los!\n"; });
  }

  function download(base64) {
    var binary = atob(base64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    if (String.fromCharCode.apply(null, bytes.subarray(0, 5)) !== "%PDF-") return;
    var url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "viewlive-demo.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }

  var acquired = false;
  window.acquireVsCodeApi = function () {
    if (acquired) throw new Error("acquireVsCodeApi darf nur einmal aufgerufen werden.");
    acquired = true;
    return {
      postMessage: function (message) {
        if (!message || typeof message !== "object") return;
        switch (message.type) {
          case "ready":
            send({ type: "preferences", preferences: panelState || {} });
            send({ type: "stylesheets", stylesheets: [] });
            loadSample().then(function (sample) {
              text = sample;
              send({ type: "document", text: text, baseUri: base, version: version });
            });
            break;
          case "edit":
            if (typeof message.text === "string") {
              text = message.text;
              version++;
              send({ type: "document", text: text, baseUri: base, version: version });
            }
            break;
          case "export":
            if (typeof message.pdf === "string") download(message.pdf);
            break;
          case "open-link":
            if (typeof message.href === "string" && /^https?:\/\//i.test(message.href)) {
              window.open(message.href, "_blank", "noopener,noreferrer");
            }
            break;
          case "read-markdown":
            send({ type: "markdown-file", id: message.id, error: "Verlinkte Dateien sind in der Web-Demo nicht verfügbar." });
            break;
          case "list-files":
            send({ type: "files", files: [] });
            break;
          case "preferences":
            panelState = message.preferences;
            break;
          case "error":
          case "export-error":
            console.warn("[ViewLive]", message.message);
            break;
        }
      },
      getState: function () { return panelState; },
      setState: function (state) { panelState = state; },
    };
  };
})();
