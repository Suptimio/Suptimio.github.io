// Vier Sortierverfahren als Generatoren. Nach jedem Vergleich ein yield, so lässt sich der Weg jeder Zahl aufzeichnen.
const swap = (a, i, j) => { [a[i], a[j]] = [a[j], a[i]]; };

function* insertion(a) {
  for (let i = 1; i < a.length; i += 1) {
    for (let j = i; j > 0; j -= 1) {
      const smaller = a[j] < a[j - 1];
      if (smaller) swap(a, j, j - 1);
      yield;
      if (!smaller) break;
    }
  }
}
function* merge(a, from = 0, to = a.length) {
  if (to - from < 2) return;
  let right = (from + to) >> 1;
  yield* merge(a, from, right);
  yield* merge(a, right, to);
  for (let left = from; left < right && right < to; left += 1) {
    if (a[right] < a[left]) {
      a.splice(left, 0, a.splice(right, 1)[0]);
      right += 1;
    }
    yield;
  }
}
function* quick(a, from = 0, to = a.length - 1) {
  if (from >= to) return;
  let border = from;
  for (let i = from; i < to; i += 1) {
    if (a[i] < a[to]) swap(a, i, border++);
    yield;
  }
  swap(a, border, to);
  yield* quick(a, from, border - 1);
  yield* quick(a, border + 1, to);
}
function* sift(a, i, size) {
  for (let child = 2 * i + 1; child < size; child = 2 * i + 1) {
    if (child + 1 < size) {
      if (a[child + 1] > a[child]) child += 1;
      yield;
    }
    const bigger = a[child] > a[i];
    if (bigger) swap(a, child, i);
    yield;
    if (!bigger) return;
    i = child;
  }
}
function* heap(a) {
  for (let i = (a.length >> 1) - 1; i >= 0; i -= 1) yield* sift(a, i, a.length);
  for (let size = a.length - 1; size > 0; size -= 1) {
    swap(a, 0, size);
    yield* sift(a, 0, size);
  }
}
export const SORTS = { insertion, merge, quick, heap };

// Alle Zwischenstände: states[k] ist die Liste nach k Vergleichen.
export function record(sort, list) {
  const a = [...list];
  const states = [[...a]];
  for (const _ of sort(a)) states.push([...a]);
  states[states.length - 1] = [...a];
  return states;
}

export const LISTS = {
  zufall: (n) => {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i -= 1) swap(a, i, Math.floor(Math.random() * (i + 1)));
    return a;
  },
  fast: (n) => {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let k = 0; k < 4; k += 1) {
      const i = Math.floor(Math.random() * (n - 3));
      swap(a, i, i + 3);
    }
    return a;
  },
  umgekehrt: (n) => Array.from({ length: n }, (_, i) => n - 1 - i),
};
