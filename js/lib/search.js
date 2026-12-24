import { distance } from "./distance.js";

// Suche über alle Inhalte. Reine Funktionen, laufen im Browser und im Test.
const plain = (text) => text.toLowerCase()
  .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const words = (text) => plain(text).split(/[^a-z0-9+#]+/).filter(Boolean);

function score(token, list) {
  let best = 0;
  // Ein Tippfehler ist erlaubt: ein Zeichen falsch, zu viel, zu wenig oder zwei vertauscht.
  for (const word of list) {
    if (word === token) return 4;
    if (word.startsWith(token)) best = Math.max(best, 3);
    else if (token.length > 2 && word.includes(token)) best = Math.max(best, 2);
    else if (token.length > 3 && distance(token, word.slice(0, token.length)) <= 1) best = Math.max(best, 1);
  }
  return best;
}

// entries: { title, detail, keywords, … }. Ein Treffer im Titel zählt mehr als einer im Rest.
export function createSearch(entries) {
  const index = entries.map((entry) => ({ entry, title: words(entry.title), rest: words(`${entry.group} ${entry.detail ?? ""} ${entry.keywords ?? ""}`) }));
  return (query) => {
    const tokens = words(query);
    if (!tokens.length) return [];
    return index
      .map(({ entry, title, rest }) => {
        const points = tokens.map((token) => Math.max(score(token, title) * 3, score(token, rest)));
        return { entry, points: points.includes(0) ? 0 : points.reduce((a, b) => a + b) };
      })
      .filter(({ points }) => points > 0)
      .sort((a, b) => b.points - a.points || a.entry.title.length - b.entry.title.length)
      .map(({ entry }) => entry);
  };
}

// In welchem Abschnitt die Fundstücke einer Szene liegen
const FINDS = { roots: "projekte", ants: "kite", metro: "blackout", relics: "website", machine: "automatisierung", cave: "ueber", deep: "kenntnisse", vents: "kontakt" };

export function entriesFrom({ projects, stations, skills, automations, triggers, finds }, period) {
  const names = Object.fromEntries([...projects, ...stations].map((x) => [x.id, x.title]));
  return [
    ...projects.map((p) => ({ group: "Projekt", title: p.title, detail: p.lead, keywords: `${p.text} ${p.facts.flat().join(" ")} ${p.keywords}`, target: p.id })),
    ...stations.map((s) => ({ group: "Werdegang", title: s.title, detail: `${s.place}, ${period(s)}`, keywords: s.keywords, target: s.id })),
    ...skills.flatMap(({ group, items }) => items.map((item) => ({
      group: "Kenntnis", title: item.name, detail: item.in ? item.in.map((id) => names[id]).join(", ") : group, keywords: `${group} ${item.keywords ?? ""}`, target: "kenntnisse",
    }))),
    ...automations.map((a) => ({ group: "Automatisierung", title: a.when, detail: a.what, keywords: names[a.project], target: "automatisierung" })),
    ...triggers.map((x) => ({ group: "Welt", title: x.title, detail: x.how, keywords: `Hintergrund Simulation Ereignis ${x.keywords}`, target: "zusammenhang" })),
    ...finds.map((f) => ({ group: "Fundstück", title: f.year, detail: f.text, keywords: "Geschichte Informatik", target: FINDS[f.scene] })),
  ];
}
