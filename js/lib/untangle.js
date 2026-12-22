// Ordnet zwei Spalten so, dass sich die Verbindungen dazwischen möglichst wenig kreuzen.
// links: [Index links, Index rechts]. left und right sind Reihenfolgen dieser Indizes.
export const places = (order) => {
  const at = [];
  order.forEach((item, i) => { at[item] = i; });
  return at;
};

// Zwei Verbindungen kreuzen sich, wenn sie links andersherum liegen als rechts.
export function crossings(links, left, right) {
  let count = 0;
  links.forEach(([a, b], i) => {
    for (const [c, d] of links.slice(i + 1)) if ((left[a] - left[c]) * (right[b] - right[d]) < 0) count += 1;
  });
  return count;
}

// Jedes yield ist eine Verbesserung: Links rückt alles auf die mittlere Höhe seiner Gegenüber.
// Dann tauschen rechts zwei die Plätze, links rückt nach, und der Tausch bleibt nur, wenn er hilft.
export function* untangle(links, left, right) {
  const count = (l, r) => crossings(links, places(l), places(r));
  const follow = (r) => {
    const at = places(r);
    const mean = left.map((item) => {
      const ends = links.filter(([a]) => a === item).map(([, b]) => at[b]);
      return [ends.reduce((a, b) => a + b, 0) / ends.length, item];
    });
    return mean.sort((a, b) => a[0] - b[0]).map(([, item]) => item);
  };

  let best = count(left, right);
  for (let better = true; better;) {
    better = false;
    for (let i = 0; i < right.length; i += 1) {
      for (let j = i; j < right.length; j += 1) {
        const r = right.with(i, right[j]).with(j, right[i]);
        const l = follow(r);
        if (count(l, r) >= best) continue;
        [left, right, best, better] = [l, r, count(l, r), true];
        yield [left, right];
      }
    }
  }
}
