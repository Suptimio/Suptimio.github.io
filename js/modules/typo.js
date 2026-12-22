import { projects, skills } from "../../content/index.js";
import { distance, path, table } from "../lib/distance.js";
import { words } from "../lib/search.js";

const KNOWN = [...new Set([...projects, ...skills.flatMap((s) => s.items)].flatMap((x) => words(x.title ?? x.name)))].filter((w) => w.length > 2 && w.length < 13);

// Rechnet die Tabelle der Editierdistanz vor, während man tippt.
export default function typo(area) {
  const input = area.querySelector("input");
  const grid = area.querySelector("table");
  const result = area.querySelector("[role=status]");

  function render() {
    const typed = words(input.value).join("").slice(0, 12);
    const best = KNOWN.map((word) => [distance(typed, word), word]).sort((a, b) => a[0] - b[0] || a[1].length - b[1].length)[0][1];
    const d = table(typed, best);
    const { cells, edits } = path(typed, best, d);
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
