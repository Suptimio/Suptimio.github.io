import * as content from "../../content/index.js";
import { period } from "../lib/period.js";
import { createSearch, entriesFrom } from "../lib/search.js";
import { toggleTheme } from "./theme.js";

const { profile } = content;
const ACTIONS = [
  { group: "Aktion", title: "E-Mail schreiben", detail: profile.email, keywords: "Kontakt Nachricht Mail bewerben", run: () => { location.href = `mailto:${profile.email}`; } },
  { group: "Aktion", title: "Lebenslauf drucken", detail: "Eine Seite, auch als PDF", keywords: "CV PDF Bewerbung speichern", run: () => print() },
  { group: "Aktion", title: "Hell oder dunkel", detail: "Design wechseln", keywords: "Theme Dark Mode Farbe Tinte", run: () => toggleTheme() },
];
const find = createSearch([...entriesFrom(content, period), ...ACTIONS]);
const START = [...ACTIONS, ...entriesFrom({ ...content, stations: [], skills: [], automations: [] }, period)];

export default function search(dialog) {
  const input = dialog.querySelector("input");
  const list = dialog.querySelector("[role=listbox]");
  const status = dialog.querySelector("[role=status]");
  let hits = [];
  let active = 0;

  function select(index) {
    active = index;
    [...list.children].forEach((option, i) => option.setAttribute("aria-selected", String(i === index)));
    const option = list.children[index];
    if (option) input.setAttribute("aria-activedescendant", option.id);
    else input.removeAttribute("aria-activedescendant");
    option?.scrollIntoView({ block: "nearest" });
  }

  function render() {
    const query = input.value.trim();
    hits = query ? find(query).slice(0, 12) : START;
    list.replaceChildren(...hits.map((hit, i) => {
      const option = document.createElement("div");
      option.id = `treffer-${i}`;
      option.role = "option";
      for (const [tag, text] of [["b", hit.title], ["span", hit.detail], ["small", hit.group]]) {
        option.append(Object.assign(document.createElement(tag), { textContent: text }));
      }
      option.addEventListener("pointermove", () => { if (active !== i) select(i); });
      option.addEventListener("click", () => open(hit));
      return option;
    }));
    status.textContent = hits.length ? "" : `Nichts gefunden für „${query}“. Frag mich gern direkt.`;
    select(0);
  }

  function open(hit) {
    dialog.close();
    if (hit.run) return hit.run();
    dispatchEvent(new CustomEvent("trace", { detail: hit.skill }));
    const target = document.getElementById(hit.skill ? "uebersicht" : hit.target) ?? document.querySelector(`[data-id="${hit.target}"]`);
    target.scrollIntoView({ block: hit.skill || !target.id ? "center" : "start", inline: "start" });
    if (target.dataset.id) target.animate([{ backgroundColor: "var(--mark)" }, { backgroundColor: "transparent" }], { duration: 1800 });
  }

  function show() {
    if (dialog.open) return;
    input.value = "";
    render();
    dialog.showModal();
  }

  input.addEventListener("input", render);
  input.addEventListener("keydown", (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && hits.length) {
      event.preventDefault();
      select((active + step + hits.length) % hits.length);
    }
    if (event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      if (hits[active]) open(hits[active]);
    }
  });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  addEventListener("keydown", (event) => {
    const typing = event.target.closest?.("input, textarea, [contenteditable]");
    if ((event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) || (event.key === "/" && !typing)) {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else show();
    }
  });
  for (const button of document.querySelectorAll("[data-open-search]")) {
    button.addEventListener("click", show);
    button.hidden = false;
  }
}
