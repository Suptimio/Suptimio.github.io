import { still } from "./motion.js";

// Verwischt Elemente waagerecht, je nach Tempo. Aufruf mit der Strecke seit dem letzten Bild, Ergebnis: ist noch etwas verwischt?
export function createWisch(id, elements, strength = 0.55) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "filters");
  svg.setAttribute("aria-hidden", "true");
  const filter = document.createElementNS(svg.namespaceURI, "filter");
  filter.id = id;
  const blur = document.createElementNS(svg.namespaceURI, "feGaussianBlur");
  filter.append(blur);
  svg.append(filter);
  document.body.append(svg);
  let speed = 0;
  return (distance) => {
    if (still.matches) return false;
    speed += (Math.abs(distance) - speed) * 0.35;
    const amount = Math.min(26, Math.max(0, speed - 3) * strength);
    const on = amount >= 0.4;
    if (on) blur.setAttribute("stdDeviation", `${amount.toFixed(1)} 0`);
    for (const el of elements) el.style.filter = on ? `url(#${id})` : "";
    return on || speed >= 1;
  };
}
