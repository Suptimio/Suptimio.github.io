import { HEIGHT, LANES, ribbon, setWord } from "./lanes.js";

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const svgEl = (tag, attributes, ...children) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  el.append(...children);
  return el;
};

const RADIUS = 7;
const LEADING = HEIGHT + 7;

// Zeichnet Wörter untereinander aus fünf parallelen Linien, jedes so breit wie das SVG.
// Gibt die Stelle zurück, an der die Stränge aus dem ersten Stamm der letzten Zeile weiterlaufen.
export function drawWords(svg, words) {
  const width = svg.clientWidth;
  const unit = Math.min(width / 112, innerHeight / 104);
  const middle = (LANES.length - 1) / 2;
  const groups = words.map((word, line) => {
    // Die Wortbreite wächst linear mit der Buchstabenbreite, also reicht eine Umrechnung.
    const [narrow, wide] = [setWord(word, 9).width, setWord(word, 10).width];
    const { letters } = setWord(word, Math.min(9 + (width / unit - narrow) / (wide - narrow), 40));
    return letters.map(({ strokes }, i) => {
      const order = line * 2 + i;
      const parts = strokes.flatMap((stroke) => [
        svgEl("path", { class: "gap", d: ribbon(stroke, RADIUS), "stroke-width": LANES.length + 0.4 }),
        ...LANES.map((lane, k) => svgEl("path", {
          class: "strand", "data-lane": lane, pathLength: 1, d: ribbon(stroke, RADIUS, k - middle),
        })),
      ]);
      const g = svgEl("g", { transform: `translate(${LANES.length / 2} ${line * LEADING + LANES.length / 2})` }, ...parts);
      g.style.setProperty("--order", order);
      return g;
    });
  });
  const height = (words.length - 1) * LEADING + HEIGHT + LANES.length / 2;
  svg.setAttribute("viewBox", `0 0 ${width / unit} ${height}`);
  svg.style.height = `${height * unit}px`;
  svg.replaceChildren(...groups.flat());
  return { unit, x: (LANES.length / 2) * unit, y: height * unit };
}
