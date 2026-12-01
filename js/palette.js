import { $, h, icon } from "./util.js";

function score(query, item) {
  if (!query) return 1;
  const hay = `${item.title} ${item.keywords || ""} ${item.group}`.toLowerCase();
  const q = query.toLowerCase().trim();
  const at = hay.indexOf(q);
  if (at === 0) return 100;
  if (at > 0) return 80 - Math.min(at, 40);
  let i = 0;
  for (const ch of hay) if (ch === q[i]) i++;
  return i === q.length ? 20 : 0;
}

export function initPalette(getCommands) {
  const dialog = $("#palette");
  const input = $("#palette-input");
  const list = $("#palette-list");
  let results = [];
  let selected = 0;

  function render() {
    const query = input.value;
    results = getCommands()
      .map((cmd) => ({ cmd, s: score(query, cmd) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => (query ? b.s - a.s : 0))
      .map((r) => r.cmd);
    selected = Math.min(selected, Math.max(0, results.length - 1));
    const nodes = [];
    let group = null;
    results.forEach((cmd, k) => {
      if (!query && cmd.group !== group) {
        group = cmd.group;
        nodes.push(h("li", { class: "palette__group", role: "presentation" }, group));
      }
      nodes.push(h("li", {
        class: "palette__item", role: "option", id: `pal-${k}`, "aria-selected": String(k === selected),
        onclick: () => run(k),
        onpointermove: () => { if (selected !== k) { selected = k; mark(); } },
      }, icon(cmd.icon || "arrow-right", "icon icon--sm"), cmd.title, cmd.hint ? h("small", {}, cmd.hint) : null));
    });
    if (!results.length) nodes.push(h("li", { class: "palette__empty" }, `Nichts gefunden für „${query}“`));
    list.replaceChildren(...nodes);
    mark();
  }

  function mark() {
    for (const el of list.querySelectorAll(".palette__item")) {
      const on = el.id === `pal-${selected}`;
      el.setAttribute("aria-selected", String(on));
      if (on) el.scrollIntoView({ block: "nearest" });
    }
    input.setAttribute("aria-activedescendant", results.length ? `pal-${selected}` : "");
  }

  function run(k) {
    const cmd = results[k];
    if (!cmd) return;
    close();
    setTimeout(() => cmd.run(), 30);
  }

  function open() {
    if (dialog.open) return;
    document.querySelector("dialog[open]")?.close();
    input.value = "";
    selected = 0;
    render();
    dialog.showModal();
    input.focus();
  }
  function close() {
    if (dialog.open) dialog.close();
  }

  input.addEventListener("input", () => { selected = 0; render(); });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") { selected = (selected + 1) % Math.max(1, results.length); mark(); event.preventDefault(); }
    else if (event.key === "ArrowUp") { selected = (selected - 1 + results.length) % Math.max(1, results.length); mark(); event.preventDefault(); }
    else if (event.key === "Enter") { run(selected); event.preventDefault(); }
  });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) close(); });
  $("#palette-open")?.addEventListener("click", open);

  document.addEventListener("keydown", (event) => {
    const typing = event.target.closest?.("input, textarea, select, [contenteditable]");
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      dialog.open ? close() : open();
    } else if (event.key === "/" && !typing && !document.querySelector("dialog[open]")) {
      event.preventDefault();
      open();
    }
  });

  return { open, close };
}
