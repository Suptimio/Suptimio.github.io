(function () {
  "use strict";

  var params = new URLSearchParams(location.hash.slice(1));
  if (params.get("autoplay") !== "1") return;

  var framed = (function () { try { return window.top !== window; } catch (e) { return true; } })();
  var aborted = false;
  var cursor = null, badge = null, badgeText = null, badgeBtn = null;

  var SCRIPT = [
    { type: " Gerade tippt hier ein simulierter Nutzer: **fett**, *kursiv* und `Code` erscheinen sofort formatiert." },
    { enter: 1 },
    { type: "## Live gerendert ✨" },
    { enter: 1 },
    { type: "Formeln auch: $a^2 + b^2 = c^2$ und ~~Tippfehler~~ Durchgestrichenes." },
    { enter: 1 },
  ];

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function wait(ms) { return sleep(ms).then(function () { if (aborted) throw new Error("aborted"); }); }

  function waitForEditor() {
    return new Promise(function (resolve) {
      var tries = 0;
      (function poll() {
        var editor = document.getElementById("editor");
        if (editor && editor.querySelector("[data-syntax]")) return resolve(editor);
        if (++tries > 120) return resolve(null);
        setTimeout(poll, 100);
      })();
    });
  }

  function waitForVisible() {
    if (!framed) return sleep(700);
    return new Promise(function (resolve) {
      var timer = setTimeout(resolve, 7000);
      addEventListener("message", function onMessage(event) {
        if (event.data && event.data.type === "portfolio-demo-visible") {
          clearTimeout(timer);
          removeEventListener("message", onMessage);
          setTimeout(resolve, 500);
        }
      });
    });
  }

  function setup() {
    var svgNS = "http://www.w3.org/2000/svg";
    cursor = document.createElement("div");
    cursor.setAttribute("aria-hidden", "true");
    Object.assign(cursor.style, {
      position: "fixed", left: "0", top: "0", zIndex: "2147483000", pointerEvents: "none",
      transform: "translate(" + innerWidth * 0.78 + "px," + innerHeight * 0.92 + "px)",
      transition: "transform .85s cubic-bezier(.22,.8,.24,1)", filter: "drop-shadow(0 3px 6px rgba(0,0,0,.45))",
    });
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "22"); svg.setAttribute("height", "26"); svg.setAttribute("viewBox", "0 0 22 26");
    var path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", "M2 1.5v19.2l5.1-4.6 3.4 7.9 3.3-1.4-3.4-7.8 7-.4z");
    path.setAttribute("fill", "#fff"); path.setAttribute("stroke", "#111"); path.setAttribute("stroke-width", "1.4"); path.setAttribute("stroke-linejoin", "round");
    svg.appendChild(path);
    cursor.appendChild(svg);
    document.body.appendChild(cursor);

    badge = document.createElement("div");
    badge.setAttribute("role", "status");
    Object.assign(badge.style, {
      position: "fixed", top: "12px", left: "50%", transform: "translateX(-50%)", zIndex: "2147483001",
      display: "flex", alignItems: "center", gap: "10px", padding: "7px 8px 7px 14px", borderRadius: "999px",
      background: "rgba(12,16,24,.9)", color: "#e7edf7", border: "1px solid rgba(255,255,255,.12)",
      font: "600 12.5px/1.2 ui-sans-serif, system-ui, 'Segoe UI', sans-serif", boxShadow: "0 10px 30px rgba(0,0,0,.35)",
      backdropFilter: "blur(8px)", whiteSpace: "nowrap",
    });
    var dot = document.createElement("span");
    Object.assign(dot.style, { width: "8px", height: "8px", borderRadius: "50%", background: "#3d8bff", boxShadow: "0 0 10px #3d8bff" });
    dot.animate([{ opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }], { duration: 1200, iterations: Infinity });
    badgeText = document.createElement("span");
    badgeText.textContent = "Demo läuft · klick rein, um selbst zu schreiben";
    badgeBtn = document.createElement("button");
    badgeBtn.type = "button";
    badgeBtn.textContent = "Überspringen";
    Object.assign(badgeBtn.style, {
      font: "inherit", fontSize: "12px", padding: "5px 10px", borderRadius: "999px", cursor: "pointer",
      border: "1px solid rgba(255,255,255,.18)", background: "rgba(255,255,255,.08)", color: "inherit",
    });
    badge.append(dot, badgeText, badgeBtn);
    document.body.appendChild(badge);
  }

  function finish(message, replay) {
    if (cursor) { cursor.remove(); cursor = null; }
    if (!badge) return;
    badgeText.textContent = message;
    badge.firstChild.style.background = "#4ade80";
    badge.firstChild.style.boxShadow = "0 0 10px #4ade80";
    if (replay) {
      badgeBtn.textContent = "Nochmal ansehen";
      badgeBtn.onclick = function () { location.reload(); };
    } else {
      badgeBtn.remove();
    }
    setTimeout(function () {
      if (!badge) return;
      badge.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" });
      setTimeout(function () { if (badge) { badge.remove(); badge = null; } }, 420);
    }, replay ? 9000 : 2200);
  }

  function moveTo(x, y) {
    cursor.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
    return wait(900);
  }

  function click() {
    var ring = document.createElement("span");
    Object.assign(ring.style, {
      position: "absolute", left: "-14px", top: "-14px", width: "28px", height: "28px", borderRadius: "50%",
      border: "2px solid #3d8bff", pointerEvents: "none",
    });
    cursor.appendChild(ring);
    ring.animate([{ transform: "scale(.3)", opacity: 1 }, { transform: "scale(1.4)", opacity: 0 }], { duration: 450, easing: "ease-out" });
    setTimeout(function () { ring.remove(); }, 460);
    return wait(250);
  }

  function input(editor, inputType, data) {
    editor.dispatchEvent(new InputEvent("beforeinput", { inputType: inputType, data: data, bubbles: true, cancelable: true }));
  }
  function caretRect() {
    var sel = getSelection();
    if (!sel.rangeCount) return null;
    var rect = sel.getRangeAt(0).getBoundingClientRect();
    return rect && (rect.top || rect.left) ? rect : null;
  }
  function followCaret() {
    var rect = caretRect();
    if (rect) {
      cursor.style.transition = "transform .18s ease-out";
      cursor.style.transform = "translate(" + Math.round(rect.right + 6) + "px," + Math.round(rect.bottom - 2) + "px)";
    }
  }
  async function typeText(editor, text) {
    for (var i = 0; i < text.length; i++) {
      if (aborted) throw new Error("aborted");
      input(editor, "insertText", text[i]);
      followCaret();
      var ch = text[i];
      await wait(ch === " " ? 70 + Math.random() * 70 : 32 + Math.random() * 55);
    }
  }

  function lastTextNode(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var last = null;
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) last = walker.currentNode;
    return last;
  }

  async function play(editor) {
    var target = editor.querySelector('[data-syntax="paragraph"] > [data-syntax="inline"]');
    var node = target && lastTextNode(target);
    if (!node) return finish("Klick ins Dokument und schreib los ✍️", false);
    target.scrollIntoView({ block: "center" });
    await wait(300);
    var range = document.createRange();
    range.setStart(node, node.nodeValue.length);
    range.collapse(true);
    var rect = range.getBoundingClientRect();
    var tx = rect.right || target.getBoundingClientRect().right, ty = rect.bottom || target.getBoundingClientRect().bottom;
    await moveTo(tx, ty - 4);
    await click();
    if (!framed) editor.focus({ preventScroll: true });
    getSelection().setBaseAndExtent(node, node.nodeValue.length, node, node.nodeValue.length);
    await wait(500);
    for (var k = 0; k < SCRIPT.length; k++) {
      var step = SCRIPT[k];
      if (step.type) await typeText(editor, step.type);
      if (step.enter) { input(editor, "insertParagraph", null); followCaret(); await wait(650); }
    }
    cursor.style.transition = "transform .85s cubic-bezier(.22,.8,.24,1)";
    await moveTo(innerWidth * 0.82, innerHeight * 0.86);
    finish("Jetzt du: klick ins Dokument und schreib los ✍️", true);
  }

  function takeOver(event) {
    if (!event.isTrusted || aborted || !cursor) return;
    if (badge && badge.contains(event.target) && event.type !== "pointerdown") return;
    aborted = true;
    finish("Du hast übernommen – viel Spaß!", false);
  }
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (type) {
    addEventListener(type, takeOver, { capture: true, passive: true });
  });

  Promise.all([waitForEditor(), waitForVisible()]).then(function (result) {
    var editor = result[0];
    if (!editor || aborted) return;
    setup();
    badgeBtn.onclick = function () { aborted = true; finish("Klick ins Dokument und schreib los ✍️", false); };
    play(editor).catch(function () { });
  });
})();
