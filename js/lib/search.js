// Suche über alle Inhalte. Reine Funktionen, laufen im Browser und im Test.
const plain = (text) => text.toLowerCase()
  .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const words = (text) => plain(text).split(/[^a-z0-9+#]+/).filter(Boolean);

// Ein Tippfehler ist erlaubt: ein Zeichen falsch, zu viel, zu wenig oder zwei vertauscht.
function nearly(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const [restA, restB] = [a.slice(i), b.slice(i)];
  return restA.slice(1) === restB.slice(1) || restA === restB.slice(1) || restA.slice(1) === restB
    || (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2));
}

function score(token, list) {
  let best = 0;
  for (const word of list) {
    if (word === token) return 4;
    if (word.startsWith(token)) best = Math.max(best, 3);
    else if (token.length > 2 && word.includes(token)) best = Math.max(best, 2);
    else if (token.length > 3 && nearly(token, word.slice(0, token.length + (word.length > token.length ? 0 : 1)))) best = Math.max(best, 1);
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

export function entriesFrom({ projects, stations, skills, automations }, period) {
  const names = Object.fromEntries([...projects, ...stations].map((x) => [x.id, x.title]));
  return [
    ...projects.map((p) => ({ group: "Projekt", title: p.title, detail: p.lead, keywords: `${p.text} ${p.facts.flat().join(" ")} ${p.keywords}`, target: p.id })),
    ...stations.map((s) => ({ group: "Werdegang", title: s.title, detail: `${s.place}, ${period(s)}`, keywords: s.keywords, target: s.id })),
    ...skills.flatMap(({ group, items }) => items.map((item) => ({
      group: "Kenntnis", title: item.name, detail: item.in ? item.in.map((id) => names[id]).join(", ") : group, keywords: `${group} ${item.keywords ?? ""}`, skill: item.name,
    }))),
    ...automations.map((a) => ({ group: "Automatisierung", title: a.when, detail: a.what, keywords: names[a.project], target: "automatisierung" })),
  ];
}
