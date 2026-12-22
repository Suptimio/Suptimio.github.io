import { projects, skills } from "../../content/index.js";
import { distance, path, table } from "../lib/distance.js";
import { words } from "../lib/search.js";

const KNOWN = [...new Set([...projects, ...skills.flatMap((s) => s.items)].flatMap((x) => words(x.title ?? x.name)))].filter((w) => w.length > 2 && w.length < 13);

const STEP = 60; // Breite je Buchstabe
const make = (tag, attributes, text = "") => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
  el.textContent = text;
  return el;
};

// Oben das getippte Wort, unten das gemeinte, dazwischen je Buchstabe ein Kabel. Grün ist, was nicht passt.
function letters(a, b, cells) {
  const x = (word, i) => ((Math.max(a.length, b.length) - word.length) / 2 + i + 0.5) * STEP;
  const cord = (i, j, className) => make("path", { class: className, d: `M${x(a, i)} 62C${x(a, i)} 130 ${x(b, j)} 130 ${x(b, j)} 198` });
  const loose = (word, i, y, end) => [make("path", { class: "wrong", d: `M${x(word, i)} ${y}V${end}` }), make("rect", { class: "wrong", x: x(word, i) - 5, y: end - 5, width: 10, height: 10 })];
  const lines = [];
  const wrong = [new Set(), new Set()];
  cells.slice(0, -1).forEach(([i, j], n) => {
    const [up, left] = [i - cells[n + 1][0], j - cells[n + 1][1]];
    const same = up === 1 && left === 1 && a[i - 1] === b[j - 1];
    for (let k = 1; k <= up && !same; k += 1) wrong[0].add(i - k);
    for (let k = 1; k <= left && !same; k += 1) wrong[1].add(j - k);
    if (up === 2) lines.push(cord(i - 1, j - 2, "wrong"), cord(i - 2, j - 1, "wrong"));
    else if (up && left) lines.push(cord(i - 1, j - 1, same ? "" : "wrong"));
    else lines.push(...(up ? loose(a, i - 1, 62, 112) : loose(b, j - 1, 198, 148)));
  });
  const row = (word, y, bad) => [...word].map((c, i) => make("text", { x: x(word, i), y, class: bad.has(i) ? "wrong" : "" }, c));
  return [...lines, ...row(a, 44, wrong[0]), ...row(b, 240, wrong[1])];
}

// Rechnet die Tabelle der Editierdistanz vor, während man tippt.
export default function typo(area) {
  const input = area.querySelector("input");
  const grid = area.querySelector("table");
  const picture = area.querySelector(".letters");
  const result = area.querySelector("[role=status]");

  function render() {
    const typed = words(input.value).join("").slice(0, 12);
    const best = KNOWN.map((word) => [distance(typed, word), word]).sort((a, b) => a[0] - b[0] || a[1].length - b[1].length)[0][1];
    const d = table(typed, best);
    const { cells, edits } = path(typed, best, d);
    picture.setAttribute("viewBox", `0 0 ${Math.max(typed.length, best.length) * STEP} 260`);
    picture.replaceChildren(...letters(typed, best, cells));
    const way = new Set(cells.map(String));
    const cell = (tag, text, className = "") => Object.assign(document.createElement(tag), { textContent: text, className });
    const line = (...cellsOfRow) => {
      const tr = document.createElement("tr");
      tr.append(...cellsOfRow);
      return tr;
    };
    grid.replaceChildren(
      line(cell("td", ""), cell("td", ""), ...[...best].map((c) => cell("th", c))),
      ...d.map((row, i) => line(cell("th", typed[i - 1] ?? ""), ...row.map((n, j) => cell("td", n, way.has(`${i},${j}`) ? "way" : "")))),
    );
    result.textContent = !typed ? "Tipp ein Wort ein, gern mit Fehlern."
      : !edits.length ? `„${best}“ ist richtig geschrieben, Abstand 0.`
        : `Am nächsten liegt „${best}“, Abstand ${edits.length}: ${edits.join(", ")}.`;
  }
  input.addEventListener("input", render);
  render();
}
