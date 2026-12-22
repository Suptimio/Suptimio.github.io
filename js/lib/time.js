// Zeit als Kommazahl in Jahren: "2026-08" ist 2026 + 7/12. Nur ein Jahr meint den Sommer, so wechseln Schuljahre.
export const start = (date) => {
  const [year, month] = date.split("-").map(Number);
  return month ? year + (month - 1) / 12 : year + 0.5;
};
export const end = (date) => (date.includes("-") ? start(date) + 1 / 12 : start(date));
export const day = (date) => {
  const d = new Date(date);
  const first = Date.UTC(d.getUTCFullYear(), 0, 1);
  return d.getUTCFullYear() + (d - first) / (Date.UTC(d.getUTCFullYear() + 1, 0, 1) - first);
};

// Verteilt überlappende Einträge auf Reihen. eigene: jeder bekommt seine eigene.
export function rows(entries, eigene) {
  const ends = [];
  return [...entries].sort((a, b) => start(a.from) - start(b.from)).map((entry) => {
    let row = eigene ? ends.length : ends.findIndex((e) => e <= start(entry.from));
    if (row < 0) row = ends.length;
    ends[row] = entry.to ? end(entry.to) : Infinity;
    return { entry, row };
  });
}
