// Kürzeste Wege von einem Knoten zu allen anderen (Edsger W. Dijkstra, 1959).
// shortcut: sucht den nächsten Knoten ohne Heap, reicht für ein paar hundert Knoten.
export function shortest(count, edges, from) {
  const far = new Array(count).fill(Infinity), came = new Array(count).fill(null), open = new Set(Array.from({ length: count }, (_, i) => i));
  far[from] = 0;
  while (open.size) {
    let here = -1;
    for (const i of open) if (here < 0 || far[i] < far[here]) here = i;
    if (far[here] === Infinity) break;
    open.delete(here);
    edges.forEach((e, edge) => {
      const next = e.a === here ? e.b : e.b === here ? e.a : -1;
      if (next >= 0 && far[here] + e.long < far[next]) { far[next] = far[here] + e.long; came[next] = { edge, from: here }; }
    });
  }
  return {
    far,
    path(to) { const steps = []; for (let at = to; came[at]; at = came[at].from) steps.unshift(came[at]); return steps; },
  };
}
