import { flock } from "./programs.js";
import { $, emit, h, reducedMotion, store, svg } from "./util.js";

export const ALGORITHMS = [
  { id: "maze", title: "Labyrinth · Randomized DFS", hint: "Tiefensuche mit Backtracking gräbt Gänge" },
  { id: "astar", title: "A*-Suche", hint: "findet den kürzesten Weg durchs Labyrinth" },
  { id: "flock", title: "Schwarm", hint: "drei Regeln, kein Anführer, folgt deinem Zeiger" },
  { id: "life", title: "Game of Life", hint: "Conways zellulärer Automat" },
  { id: "sort", title: "Sortieralgorithmen", hint: "14 Verfahren im Wechsel – oder direkt eins wählen:" },
  { id: "langton", title: "Langtons Ameise", hint: "drei Ameisen, zwei einfache Regeln" },
  { id: "prim", title: "Labyrinth · Prim", hint: "wächst zufällig von einer Frontier aus" },
  { id: "bfs", title: "Breitensuche", hint: "Wellenfront mit gleichem Abstand je Ring" },
  { id: "rule", title: "Elementarer Automat", hint: "Wolfram-Regeln 30, 90, 110, 150, 184" },
];
const SEQUENCE = ALGORITHMS.map((a) => a.id);
const fmt = (v) => v.toLocaleString("de-DE");

const pulsar = [];
for (const y of [0, 5, 7, 12]) for (const x of [2, 3, 4, 8, 9, 10]) pulsar.push([x, y], [y, x]);
export const PATTERNS = {
  glider: { name: "Gleiter", cells: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]] },
  lwss: { name: "Raumschiff", cells: [[1, 0], [4, 0], [0, 1], [0, 2], [4, 2], [0, 3], [1, 3], [2, 3], [3, 3]] },
  pulsar: { name: "Pulsar", cells: pulsar },
  rpent: { name: "R-Pentomino", cells: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]] },
  acorn: { name: "Eichel", cells: [[1, 0], [3, 1], [0, 2], [1, 2], [4, 2], [5, 2], [6, 2]] },
  gun: {
    name: "Gleiterkanone",
    cells: [[24, 0], [22, 1], [24, 1], [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2], [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3],
      [0, 4], [1, 4], [10, 4], [16, 4], [20, 4], [21, 4], [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5], [22, 5], [24, 5],
      [10, 6], [16, 6], [24, 6], [11, 7], [15, 7], [12, 8], [13, 8]],
  },
};
const patternSize = (cells) => cells.reduce(([w, hh], [x, y]) => [Math.max(w, x + 1), Math.max(hh, y + 1)], [0, 0]);

function shuffle(list) {
  for (let k = list.length - 1; k > 0; k--) {
    const j = (Math.random() * (k + 1)) | 0;
    [list[k], list[j]] = [list[j], list[k]];
  }
  return list;
}

class MinHeap {
  constructor() { this.nodes = []; this.prio = []; }
  get size() { return this.nodes.length; }
  push(node, priority) {
    const { nodes, prio } = this;
    let i = nodes.length;
    nodes.push(node); prio.push(priority);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (prio[parent] <= prio[i]) break;
      [nodes[i], nodes[parent]] = [nodes[parent], nodes[i]];
      [prio[i], prio[parent]] = [prio[parent], prio[i]];
      i = parent;
    }
  }
  pop() {
    const { nodes, prio } = this;
    const top = nodes[0];
    const lastNode = nodes.pop(); const lastPrio = prio.pop();
    if (nodes.length) {
      nodes[0] = lastNode; prio[0] = lastPrio;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < nodes.length && prio[l] < prio[m]) m = l;
        if (r < nodes.length && prio[r] < prio[m]) m = r;
        if (m === i) break;
        [nodes[i], nodes[m]] = [nodes[m], nodes[i]];
        [prio[i], prio[m]] = [prio[m], prio[i]];
        i = m;
      }
    }
    return top;
  }
}

const SORTS = {
  Quicksort: function* (a) {
    const stack = [[0, a.length - 1]];
    while (stack.length) {
      const [lo, hi] = stack.pop();
      if (lo >= hi) continue;
      const pivot = a[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        yield ["cmp", j, hi];
        if (a[j] < pivot) { [a[i], a[j]] = [a[j], a[i]]; yield ["swap", i, j]; i++; }
      }
      [a[i], a[hi]] = [a[hi], a[i]];
      yield ["swap", i, hi];
      stack.push([lo, i - 1], [i + 1, hi]);
    }
  },
  Bubblesort: function* (a) {
    for (let end = a.length - 1; end > 0; end--) {
      let swapped = false;
      for (let i = 0; i < end; i++) {
        yield ["cmp", i, i + 1];
        if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; yield ["swap", i, i + 1]; swapped = true; }
      }
      if (!swapped) return;
    }
  },
  Mergesort: function* (a) {
    const aux = a.slice();
    function* merge(lo, mid, hi) {
      for (let k = lo; k <= hi; k++) aux[k] = a[k];
      let i = lo, j = mid + 1;
      for (let k = lo; k <= hi; k++) {
        if (i > mid) a[k] = aux[j++];
        else if (j > hi) a[k] = aux[i++];
        else { yield ["cmp", i, j]; a[k] = aux[j] < aux[i] ? aux[j++] : aux[i++]; }
        yield ["write", k];
      }
    }
    function* sort(lo, hi) {
      if (lo >= hi) return;
      const mid = (lo + hi) >> 1;
      yield* sort(lo, mid);
      yield* sort(mid + 1, hi);
      yield* merge(lo, mid, hi);
    }
    yield* sort(0, a.length - 1);
  },
  Insertionsort: function* (a) {
    for (let i = 1; i < a.length; i++) {
      for (let j = i; j > 0; j--) {
        yield ["cmp", j - 1, j];
        if (a[j - 1] <= a[j]) break;
        [a[j - 1], a[j]] = [a[j], a[j - 1]];
        yield ["swap", j - 1, j];
      }
    }
  },
  Heapsort: function* (a) {
    function* sift(start, end) {
      let root = start;
      while (root * 2 + 1 <= end) {
        let child = root * 2 + 1;
        yield ["cmp", child, root];
        if (child + 1 <= end && a[child] < a[child + 1]) child++;
        if (a[root] >= a[child]) return;
        [a[root], a[child]] = [a[child], a[root]];
        yield ["swap", root, child];
        root = child;
      }
    }
    for (let s = (a.length >> 1) - 1; s >= 0; s--) yield* sift(s, a.length - 1);
    for (let end = a.length - 1; end > 0; end--) {
      [a[0], a[end]] = [a[end], a[0]];
      yield ["swap", 0, end];
      yield* sift(0, end - 1);
    }
  },
  Selectionsort: function* (a) {
    for (let i = 0; i < a.length - 1; i++) {
      let min = i;
      for (let j = i + 1; j < a.length; j++) {
        yield ["cmp", min, j];
        if (a[j] < a[min]) min = j;
      }
      if (min !== i) { [a[i], a[min]] = [a[min], a[i]]; yield ["swap", i, min]; }
    }
  },
  "Radixsort (LSD)": function* (a) {
    const max = Math.max(...a);
    for (let exp = 1; Math.floor(max / exp) > 0; exp *= 4) {
      const buckets = [[], [], [], []];
      for (let i = 0; i < a.length; i++) { yield ["read", i]; buckets[Math.floor(a[i] / exp) % 4].push(a[i]); }
      let k = 0;
      for (const bucket of buckets) for (const v of bucket) { a[k] = v; yield ["write", k]; k++; }
    }
  },
  Shellsort: function* (a) {
    for (const gap of [701, 301, 132, 57, 23, 10, 4, 1]) {
      if (gap >= a.length) continue;
      for (let i = gap; i < a.length; i++) {
        for (let j = i; j >= gap; j -= gap) {
          yield ["cmp", j - gap, j];
          if (a[j - gap] <= a[j]) break;
          [a[j - gap], a[j]] = [a[j], a[j - gap]];
          yield ["swap", j - gap, j];
        }
      }
    }
  },
  Pancakesort: function* (a) {
    function* flip(k) {
      for (let i = 0, j = k; i < j; i++, j--) { [a[i], a[j]] = [a[j], a[i]]; yield ["swap", i, j]; }
    }
    for (let size = a.length; size > 1; size--) {
      let max = 0;
      for (let i = 1; i < size; i++) { yield ["cmp", max, i]; if (a[i] > a[max]) max = i; }
      if (max === size - 1) continue;
      if (max > 0) yield* flip(max);
      yield* flip(size - 1);
    }
  },
  Combsort: function* (a) {
    let gap = a.length, sorted = false;
    while (!sorted) {
      gap = Math.floor(gap / 1.3);
      if (gap <= 1) { gap = 1; sorted = true; }
      for (let i = 0; i + gap < a.length; i++) {
        yield ["cmp", i, i + gap];
        if (a[i] > a[i + gap]) { [a[i], a[i + gap]] = [a[i + gap], a[i]]; yield ["swap", i, i + gap]; sorted = false; }
      }
    }
  },
  Gnomesort: function* (a) {
    let i = 1;
    while (i < a.length) {
      if (i === 0) { i = 1; continue; }
      yield ["cmp", i - 1, i];
      if (a[i - 1] <= a[i]) i++;
      else { [a[i - 1], a[i]] = [a[i], a[i - 1]]; yield ["swap", i - 1, i]; i--; }
    }
  },
  Shakersort: function* (a) {
    let lo = 0, hi = a.length - 1, swapped = true;
    while (swapped) {
      swapped = false;
      for (let i = lo; i < hi; i++) {
        yield ["cmp", i, i + 1];
        if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; yield ["swap", i, i + 1]; swapped = true; }
      }
      hi--;
      for (let i = hi; i > lo; i--) {
        yield ["cmp", i - 1, i];
        if (a[i - 1] > a[i]) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; yield ["swap", i - 1, i]; swapped = true; }
      }
      lo++;
    }
  },
  Cyclesort: function* (a) {
    for (let start = 0; start < a.length - 1; start++) {
      let item = a[start], pos = start;
      for (let i = start + 1; i < a.length; i++) { yield ["cmp", start, i]; if (a[i] < item) pos++; }
      if (pos === start) continue;
      while (item === a[pos]) pos++;
      [a[pos], item] = [item, a[pos]];
      yield ["write", pos];
      while (pos !== start) {
        pos = start;
        for (let i = start + 1; i < a.length; i++) { yield ["cmp", start, i]; if (a[i] < item) pos++; }
        while (item === a[pos]) pos++;
        [a[pos], item] = [item, a[pos]];
        yield ["write", pos];
      }
    }
  },
  "Odd-Even-Sort": function* (a) {
    let sorted = false;
    while (!sorted) {
      sorted = true;
      for (const first of [1, 0]) {
        for (let i = first; i < a.length - 1; i += 2) {
          yield ["cmp", i, i + 1];
          if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; yield ["swap", i, i + 1]; sorted = false; }
        }
      }
    }
  },
};
export const SORT_NAMES = Object.keys(SORTS);
const RULES = [
  { rule: 30, name: "Chaos aus einer Zelle", random: false },
  { rule: 90, name: "Sierpiński-Dreieck", random: false },
  { rule: 110, name: "Turing-vollständig", random: true },
  { rule: 150, name: "XOR-Muster", random: false },
  { rule: 184, name: "Verkehrsfluss", random: true },
];

function parseColor(str) {
  const nums = (str.match(/[\d.]+/g) || []).map(Number);
  if (str.startsWith("color(")) return nums.slice(0, 3).map((v) => Math.round(v * 255));
  return nums.length >= 3 ? nums.slice(0, 3) : [61, 139, 255];
}

export function initHero() {
  const canvas = $("#hero-canvas");
  const hero = $("#top");
  if (!canvas || !hero) return null;
  const ctx = canvas.getContext("2d");
  const dock = $("#algo-dock");
  const label = $("#algo-label");
  const stat = $("#algo-stat");
  const snakeHud = $("#snake-hud");
  const lifeHud = $("#life-hud");
  const pauseBtn = $("#algo-pause");

  let W = 0, H = 0, dpr = 1, cell = 22, cols = 0, rows = 0, n = 0;
  let wall, heat, mark, quiet, mouse = null;
  let accent = [61, 139, 255], ink = [230, 237, 247], light = false;
  let visible = true, paused = false, raf = 0, last = 0, statTimer = 0;
  let seqIndex = 0, mode = null, maze = null, game = null, resumeId = "maze";
  let sortPick = 0, rulePick = 0;

  const idx = (x, y) => y * cols + x;

  function readColors() {
    const probe = document.createElement("span");
    probe.hidden = true;
    hero.append(probe);
    probe.style.color = "var(--accent)";
    accent = parseColor(getComputedStyle(probe).color);
    probe.style.color = "var(--fg)";
    ink = parseColor(getComputedStyle(probe).color);
    probe.remove();
    light = document.documentElement.dataset.theme === "light";
  }

  // Text und Knöpfe des Intros sind im Raster belegt. Auf schmalen Fenstern bliebe sonst kein Weg übrig, da wird nur blasser gezeichnet.
  let quietAlpha = 0;
  const blocked = (i) => !quietAlpha && quiet[i];
  function findQuiet() {
    quiet = new Uint8Array(n);
    quietAlpha = cols > 45 ? 0 : 0.22;
    const from = canvas.getBoundingClientRect();
    for (const el of [...$(".hero__content").children, dock]) {
      const r = el.getBoundingClientRect();
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const px = from.left + (x + 0.5) * cell, py = from.top + (y + 0.5) * cell;
        if (px > r.left - 10 && px < r.right + 10 && py > r.top - 10 && py < r.bottom + 10) quiet[idx(x, y)] = 1;
      }
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    W = rect.width; H = rect.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const nextCell = W < 640 ? 17 : W < 1100 ? 20 : 22;
    const nextCols = Math.ceil(W / nextCell);
    const nextRows = Math.ceil(H / nextCell);
    const changed = nextCell !== cell || nextCols !== cols || nextRows !== rows || !wall;
    if (changed) {
      cell = nextCell; cols = nextCols; rows = nextRows;
      n = cols * rows;
      wall = new Uint8Array(n);
      heat = new Float32Array(n);
      mark = new Uint8Array(n);
    }
    findQuiet();
    return changed;
  }

  function createMaze(kind = "dfs") {
    const mc = cols % 2 ? cols : cols - 1;
    const mr = rows % 2 ? rows : rows - 1;
    wall.fill(1); heat.fill(0); mark.fill(0);
    const carve = (x, y) => { const i = idx(x, y); wall[i] = 0; heat[i] = 1; };
    const inside = (x, y) => x > 0 && y > 0 && x < mc - 1 && y < mr - 1;
    let total = 0;
    for (let y = 1; y < mr - 1; y += 2) for (let x = 1; x < mc - 1; x += 2) if (!blocked(idx(x, y))) total++;
    const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
    let visited = 1, acc = 0, done = false, head = [1, 1];
    carve(1, 1);
    let step;
    if (kind === "dfs") {
      const stack = [[1, 1]];
      step = () => {
        const [x, y] = stack[stack.length - 1];
        head = [x, y];
        shuffle(dirs);
        for (const [dx, dy] of dirs) {
          const nx = x + dx, ny = y + dy;
          if (inside(nx, ny) && wall[idx(nx, ny)] && !blocked(idx(nx, ny))) {
            carve(x + dx / 2, y + dy / 2);
            carve(nx, ny);
            stack.push([nx, ny]);
            head = [nx, ny];
            visited++;
            return;
          }
        }
        stack.pop();
        if (!stack.length) done = true;
      };
    } else {
      const frontier = [];
      const addFrontier = (x, y) => {
        for (const [dx, dy] of dirs) {
          const nx = x + dx, ny = y + dy;
          const i = idx(nx, ny);
          if (inside(nx, ny) && wall[i] && !mark[i] && !blocked(i)) { mark[i] = 1; frontier.push(i); }
        }
      };
      addFrontier(1, 1);
      step = () => {
        const k = (Math.random() * frontier.length) | 0;
        const i = frontier[k];
        frontier[k] = frontier[frontier.length - 1];
        frontier.pop();
        const x = i % cols, y = (i / cols) | 0;
        shuffle(dirs);
        for (const [dx, dy] of dirs) {
          const nx = x + dx, ny = y + dy;
          if (inside(nx, ny) && !wall[idx(nx, ny)]) { carve(x + dx / 2, y + dy / 2); break; }
        }
        carve(x, y);
        mark[i] = 0;
        head = [x, y];
        visited++;
        addFrontier(x, y);
        if (!frontier.length) done = true;
      };
    }
    const rate = kind === "dfs" ? (total * 2) / 12 : total / 12;
    return {
      id: kind === "dfs" ? "maze" : "prim", kind, mc, mr,
      label: kind === "dfs" ? "Labyrinth · Randomized DFS" : "Labyrinth · Randomized Prim",
      update(dt) {
        acc += rate * dt;
        while (acc >= 1 && !done) { acc--; step(); }
        return done;
      },
      finish() { while (!done) step(); },
      stat: () => `${fmt(visited)} / ${fmt(total)} Zellen`,
      draw() {
        drawCells((i) => (mark[i] ? 0.24 : wall[i] ? 0 : 0.07 + heat[i] * 0.5));
        if (!done) drawCell(head[0], head[1], 1, true);
      },
    };
  }

  // Ist der Weg gefunden, fährt ein Zug mit fünf Wagen darüber.
  const onTrain = (ride, k) => ride > 0 && ride - k >= 0 && ride - k < 5;

  function readyMaze(kind) {
    if (!maze || maze.kind !== kind) maze = createMaze(kind);
    maze.finish();
    return maze;
  }

  function createAStar(m) {
    const gx = m.mc - 2, gy = m.mr - 2;
    const start = idx(1, 1), goal = idx(gx, gy);
    const g = new Float32Array(n).fill(Infinity);
    const came = new Int32Array(n).fill(-1);
    const open = new MinHeap();
    mark.fill(0);
    const hFn = (i) => Math.abs((i % cols) - gx) + Math.abs(((i / cols) | 0) - gy);
    g[start] = 0; open.push(start, hFn(start)); mark[start] = 1;
    let visited = 0, found = false, path = [], shown = 0, ride = 0, acc = 0;
    let passages = 0;
    for (let i = 0; i < n; i++) if (!wall[i]) passages++;
    const rate = Math.max(40, passages / 11);
    const step = () => {
      const cur = open.pop();
      if (mark[cur] === 2) return;
      mark[cur] = 2; heat[cur] = 1; visited++;
      if (cur === goal) {
        found = true;
        for (let c = cur; c !== -1; c = came[c]) path.push(c);
        path.reverse();
        return;
      }
      const x = cur % cols, y = (cur / cols) | 0;
      const nbs = [x > 0 ? cur - 1 : -1, x < cols - 1 ? cur + 1 : -1, y > 0 ? cur - cols : -1, y < rows - 1 ? cur + cols : -1];
      for (const nb of nbs) {
        if (nb < 0 || wall[nb] || mark[nb] === 2) continue;
        const ng = g[cur] + 1;
        if (ng < g[nb]) {
          g[nb] = ng; came[nb] = cur;
          open.push(nb, ng + hFn(nb) * 1.001);
          mark[nb] = 1;
        }
      }
    };
    return {
      id: "astar", label: "A*-Suche · Manhattan-Heuristik",
      update(dt) {
        if (!found) {
          acc += rate * dt;
          while (acc >= 1 && !found && open.size) { acc--; step(); }
          if (!found && !open.size) return true;
        } else if (shown < path.length) {
          shown = Math.min(path.length, shown + dt * 55);
        } else if ((ride += dt * 26) > path.length + 20) {
          return true;
        }
        return false;
      },
      finish() { while (!found && open.size) step(); shown = path.length; },
      stat: () => found
        ? `Pfad: ${path.length} Felder · ${fmt(visited)} besucht`
        : `${fmt(visited)} Knoten besucht`,
      draw() {
        drawCells((i) => {
          if (wall[i]) return 0;
          const base = mark[i] === 2 ? 0.15 : mark[i] === 1 ? 0.34 : 0.06;
          return base + heat[i] * 0.4;
        });
        for (let k = 0; k < shown; k++) {
          const i = path[k];
          drawCell(i % cols, (i / cols) | 0, onTrain(ride, k) ? 1 : 0.5, onTrain(ride, k));
        }
        drawCell(1, 1, 1, true);
        drawCell(gx, gy, 1, true);
      },
    };
  }

  function createBFS(m) {
    const start = idx(1, 1), goal = idx(m.mc - 2, m.mr - 2);
    const dist = new Int32Array(n).fill(-1);
    const came = new Int32Array(n).fill(-1);
    heat.fill(0);
    let frontier = [start], ring = 0, visited = 1, acc = 0, path = null, shown = 0, wave = 0, ride = 0;
    dist[start] = 0;
    const expand = () => {
      const next = [];
      for (const cur of frontier) {
        const x = cur % cols, y = (cur / cols) | 0;
        for (const nb of [x > 0 ? cur - 1 : -1, x < cols - 1 ? cur + 1 : -1, y > 0 ? cur - cols : -1, y < rows - 1 ? cur + cols : -1]) {
          if (nb < 0 || wall[nb] || dist[nb] >= 0) continue;
          dist[nb] = dist[cur] + 1; came[nb] = cur; heat[nb] = 1;
          next.push(nb); visited++;
        }
      }
      frontier = next;
      ring++;
      if (!frontier.length) {
        path = [];
        for (let c = goal; c !== -1; c = came[c]) path.push(c);
        path.reverse();
      }
    };
    return {
      id: "bfs", label: "Breitensuche · Wellenfront",
      update(dt) {
        if (!path) {
          acc += 15 * dt;
          while (acc >= 1 && !path) { acc--; expand(); }
          return false;
        }
        wave += dt;
        if (shown < path.length) { shown = Math.min(path.length, shown + dt * 55); return false; }
        return (ride += dt * 26) > path.length + 20;
      },
      finish() { while (!path) expand(); shown = path.length; },
      stat: () => (path ? `Ziel: ${path.length - 1} Schritte · ${fmt(visited)} Felder` : `Ring ${ring} · ${fmt(visited)} Felder`),
      draw() {
        drawCells((i) => {
          if (wall[i]) return 0;
          if (dist[i] < 0) return 0.05;
          const band = path ? (((dist[i] - wave * 14) % 18) + 18) % 18 : 99;
          return 0.1 + heat[i] * 0.45 + (band < 2 ? 0.2 : 0);
        });
        for (let k = 0; k < shown; k++) {
          const i = path[k];
          drawCell(i % cols, (i / cols) | 0, onTrain(ride, k) ? 1 : 0.5, onTrain(ride, k));
        }
        drawCell(1, 1, 1, true);
        drawCell(m.mc - 2, m.mr - 2, 1, true);
      },
    };
  }

  function lifeStep(cur, nxt) {
    let pop = 0;
    for (let y = 0; y < rows; y++) {
      const up = ((y - 1 + rows) % rows) * cols, mid = y * cols, down = ((y + 1) % rows) * cols;
      for (let x = 0; x < cols; x++) {
        const l = (x - 1 + cols) % cols, r = (x + 1) % cols;
        const count = cur[up + l] + cur[up + x] + cur[up + r] + cur[mid + l] + cur[mid + r] + cur[down + l] + cur[down + x] + cur[down + r];
        const i = mid + x;
        const alive = cur[i] ? (count === 2 || count === 3) : count === 3;
        nxt[i] = alive ? 1 : 0;
        if (alive) { pop++; if (!cur[i]) heat[i] = 1; }
      }
    }
    return pop;
  }

  function createFlock() {
    heat.fill(0);
    const swarm = flock({ cols, rows, solid: quiet, view: () => [0, rows], pointer: () => mouse }, Math.round(n / 22));
    const pen = {
      cells: (glow, a) => drawCells((i) => glow[i] * a),
      dot: (x, y, s) => { ctx.fillStyle = `rgb(${accent.join(",")})`; ctx.fillRect((x - s / 2) * cell, (y - s / 2) * cell, s * cell, s * cell); },
    };
    let time = 0;
    return {
      id: "flock", label: "Schwarm · Boids",
      update(dt) { swarm.update(dt); return !mouse && (time += dt) > 30; },
      finish() { for (let k = 0; k < 300; k++) swarm.update(0.033); },
      stat: swarm.stat,
      draw() { swarm.draw(pen); },
    };
  }

  function createLife() {
    let cur = new Uint8Array(n), nxt = new Uint8Array(n);
    heat.fill(0);
    for (let i = 0; i < n; i++) cur[i] = Math.random() < 0.26 ? 1 : 0;
    let gen = 0, acc = 0, time = 0, pop = 0, lastPop = -1, stable = 0;
    const step = () => {
      pop = lifeStep(cur, nxt);
      [cur, nxt] = [nxt, cur];
      gen++;
      stable = Math.abs(pop - lastPop) <= 2 ? stable + 1 : 0;
      lastPop = pop;
    };
    return {
      id: "life", label: "Game of Life · Conway",
      cells: () => cur,
      update(dt) {
        time += dt; acc += dt;
        while (acc >= 0.16) { acc -= 0.16; step(); }
        return time > 30 || stable > 30 || (gen > 5 && pop === 0);
      },
      finish() { for (let k = 0; k < 40; k++) step(); },
      stat: () => `Generation ${gen} · ${fmt(pop)} Zellen`,
      draw() { drawCells((i) => (cur[i] ? 0.12 + heat[i] * 0.3 : heat[i] * 0.08)); },
    };
  }

  function createLangton() {
    const grid = new Uint8Array(n);
    heat.fill(0);
    const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const cx = cols >> 1, cy = rows >> 1;
    const ants = [[cx - 8, cy - 2, 0], [cx + 7, cy - 4, 2], [cx, cy + 5, 1]]
      .map(([x, y, d]) => ({ x: (x + cols) % cols, y: (y + rows) % rows, d }));
    let steps = 0, time = 0, acc = 0, on = 0;
    const step = () => {
      for (const a of ants) {
        const i = idx(a.x, a.y);
        a.d = grid[i] ? (a.d + 3) % 4 : (a.d + 1) % 4;
        grid[i] ^= 1;
        on += grid[i] ? 1 : -1;
        heat[i] = 1;
        a.x = (a.x + DIRS[a.d][0] + cols) % cols;
        a.y = (a.y + DIRS[a.d][1] + rows) % rows;
      }
      steps++;
    };
    return {
      id: "langton", label: "Langtons Ameise · 3 Ameisen",
      update(dt) {
        time += dt;
        acc += Math.min(240, 20 + time * time * 0.55) * dt;
        while (acc >= 1) { acc--; step(); }
        return time > 38;
      },
      finish() { for (let k = 0; k < 2500; k++) step(); },
      stat: () => `Schritt ${fmt(steps)} · ${fmt(on)} schwarz`,
      draw() {
        drawCells((i) => (grid[i] ? 0.2 + heat[i] * 0.35 : heat[i] * 0.12));
        for (const a of ants) drawCell(a.x, a.y, 1, true);
      },
    };
  }

  function createSort(wanted) {
    heat.fill(0);
    const top = Math.ceil(150 / cell);
    const base = Math.max(top + 4, rows - Math.ceil(190 / cell));
    const maxH = base - top;
    const len = cols;
    const values = shuffle(Array.from({ length: len }, (_, k) => 1 + Math.round(((k + 1) / len) * (maxH - 1))));
    const name = SORTS[wanted] ? wanted : SORT_NAMES[sortPick++ % SORT_NAMES.length];
    let total = 0;
    for (const _ of SORTS[name]([...values])) total++;
    const it = SORTS[name](values);
    const rate = Math.max(Math.min(40, Math.max(12, total / 20)), total / 32);
    const colHeat = new Float32Array(len);
    let acc = 0, cmp = 0, swp = 0, wr = 0, focus = [-1, -1], done = false, sweep = 0, hold = 0;
    const step = () => {
      const r = it.next();
      if (r.done) { done = true; focus = [-1, -1]; return; }
      const [type, i, j = -1] = r.value;
      focus = [i, j];
      if (type === "cmp") cmp++;
      else if (type === "swap") { swp++; colHeat[i] = 1; colHeat[j] = 1; }
      else if (type === "write") { wr++; colHeat[i] = 1; }
    };
    const gap = () => (cell > 18 ? 2 : 1.5);
    const block = (b, y, alpha, glow = false) => {
      const g = gap();
      ctx.globalAlpha = Math.min(1, alpha);
      if (glow) ctx.fillStyle = `rgb(${ink.join(",")})`;
      ctx.fillRect(b * cell + g, y * cell + g, cell - g * 2, cell - g * 2);
      if (glow) ctx.fillStyle = `rgb(${accent.join(",")})`;
      ctx.globalAlpha = 1;
    };
    return {
      id: "sort", sortName: name, label: `Sortieren · ${name}`,
      update(dt) {
        const decay = Math.exp(-dt * 2.5);
        for (let k = 0; k < len; k++) colHeat[k] *= decay;
        if (!done) {
          acc += rate * dt;
          while (acc >= 1 && !done) { acc--; step(); }
          return false;
        }
        if (sweep < len) { sweep = Math.min(len, sweep + (dt * len) / 1.8); return false; }
        return (hold += dt) > 3;
      },
      finish() { while (!done) step(); sweep = len; },
      stat: () => `${done ? "✓ " : ""}${fmt(cmp)} Vergleiche · ${wr ? `${fmt(wr)} Zuweisungen` : `${fmt(swp)} Tausch`}`,
      draw() {
        ctx.fillStyle = `rgb(${accent.join(",")})`;
        for (let x = 0; x < len; x++) {
          const v = values[x];
          const a = 0.12 + colHeat[x] * 0.45 + (x < sweep ? 0.22 : 0);
          for (let k = 1; k < v; k++) block(x, base - k, a);
          const hot = x === focus[0] || x === focus[1];
          block(x, base - v, hot ? 1 : a + 0.25, hot);
        }
      },
    };
  }

  function createRule() {
    heat.fill(0);
    const { rule, name, random } = RULES[rulePick++ % RULES.length];
    const grid = new Uint8Array(n);
    const top = Math.ceil(130 / cell);
    let row = top, gen = 0, acc = 0, scrolled = 0;
    if (random) for (let x = 0; x < cols; x++) grid[idx(x, top)] = Math.random() < (rule === 184 ? 0.45 : 0.5) ? 1 : 0;
    else grid[idx(cols >> 1, top)] = 1;
    const compute = (r) => {
      const prev = (r - 1) * cols;
      for (let x = 0; x < cols; x++) {
        const l = grid[prev + ((x - 1 + cols) % cols)], c = grid[prev + x], rr = grid[prev + ((x + 1) % cols)];
        const v = (rule >> ((l << 2) | (c << 1) | rr)) & 1;
        grid[r * cols + x] = v;
        if (v) heat[r * cols + x] = 1;
      }
    };
    const step = () => {
      if (row < rows - 1) {
        row++;
        compute(row);
      } else {
        grid.copyWithin(top * cols, (top + 1) * cols, rows * cols);
        heat.copyWithin(top * cols, (top + 1) * cols, rows * cols);
        compute(rows - 1);
        scrolled++;
      }
      gen++;
    };
    return {
      id: "rule", label: `Elementarer Automat · Regel ${rule}`,
      update(dt) {
        acc += 9 * dt;
        while (acc >= 1) { acc--; step(); }
        return scrolled > 90;
      },
      finish() { for (let k = 0; k < rows; k++) step(); },
      stat: () => `${name} · Gen. ${gen}`,
      draw() { drawCells((i) => (grid[i] ? 0.18 + heat[i] * 0.4 : 0)); },
    };
  }

  function createSnake() {
    const top = Math.ceil(170 / cell), bottom = rows - Math.ceil(40 / cell) - 1;
    const left = 1, right = cols - 2;
    const cx = Math.floor((left + right) / 2), cy = Math.floor((top + bottom) / 2);
    const body = [0, 1, 2, 3].map((k) => ({ x: cx - k, y: cy }));
    let dir = { x: 1, y: 0 };
    const queue = [];
    let speed = 0.11, acc = -0.5, score = 0, over = false, food = null, bornAt = 0;
    let best = store.get("snake-best", 0);
    heat.fill(0);
    const occupied = (x, y) => body.some((s) => s.x === x && s.y === y);
    const spawn = () => {
      for (let tries = 0; tries < 500; tries++) {
        const x = left + ((Math.random() * (right - left + 1)) | 0);
        const y = top + ((Math.random() * (bottom - top + 1)) | 0);
        if (!occupied(x, y)) return { x, y };
      }
      return { x: left, y: top };
    };
    food = spawn();
    const setHud = (hint) => setArcadeHud(score, best, hint);
    setHud("Pfeiltasten / WASD · Wischen auf Mobilgeräten · Esc beendet");

    const tick = () => {
      if (queue.length) dir = queue.shift();
      const head = { x: body[0].x + dir.x, y: body[0].y + dir.y };
      const eating = head.x === food.x && head.y === food.y;
      const hitsSelf = body.some((s, k) => s.x === head.x && s.y === head.y && (eating || k < body.length - 1));
      if (head.x < left || head.x > right || head.y < top || head.y > bottom || hitsSelf) {
        over = true;
        tone(196, 0.25, "square", 0.05); tone(147, 0.45, "square", 0.05, 0.2);
        if (score > best) { best = score; store.set("snake-best", best); }
        setHud("Game over · Leertaste: nochmal · Esc: beenden");
        emit("pf:egg", "snake");
        emit("pf:gameover", score);
        return;
      }
      body.unshift(head);
      if (eating) {
        score++;
        tone(660, 0.08, "square", 0.035); tone(880, 0.1, "square", 0.035, 0.06);
        speed = Math.max(0.055, speed - 0.0035);
        heat[idx(food.x, food.y)] = 1;
        food = spawn();
        bornAt = performance.now();
        setHud();
      } else {
        body.pop();
      }
    };

    return {
      id: "snake", label: "Snake",
      get over() { return over; },
      update(dt) {
        if (over) return false;
        acc += dt;
        while (acc >= speed && !over) { acc -= speed; tick(); }
        return false;
      },
      turn(dx, dy) {
        if (over) return;
        const ref = queue.length ? queue[queue.length - 1] : dir;
        if ((dx === -ref.x && dy === -ref.y) || (dx === ref.x && dy === ref.y)) return;
        if (queue.length < 3) queue.push({ x: dx, y: dy });
      },
      stat: () => `Score ${score} · Best ${best}`,
      draw() {
        ctx.strokeStyle = `rgba(${accent.join(",")},0.35)`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.strokeRect(left * cell - 0.5, top * cell - 0.5, (right - left + 1) * cell + 1, (bottom - top + 1) * cell + 1);
        ctx.setLineDash([]);
        drawCells((i) => heat[i] * 0.5);
        const pulse = 0.65 + Math.sin(performance.now() / 180) * 0.25;
        const grow = Math.min(1, (performance.now() - bornAt) / 250);
        ctx.fillStyle = `rgba(${ink.join(",")},${pulse})`;
        const pad = 3 + (1 - grow) * 6;
        ctx.fillRect(food.x * cell + pad, food.y * cell + pad, cell - pad * 2, cell - pad * 2);
        body.forEach((s, k) => drawCell(s.x, s.y, 1 - (k / body.length) * 0.55, k === 0));
        if (over) drawGameOver(`Score ${score}  ·  Leertaste = nochmal`);
      },
    };
  }

  const setArcadeHud = (score, best, hint) => {
    $("#snake-score").textContent = String(score);
    $("#snake-best").textContent = String(best);
    if (hint) $("#snake-hint").textContent = hint;
  };
  const playTop = () => Math.ceil((W < 640 ? 210 : 170) / cell);

  let audio = null, soundOn = store.get("game-sound", true);
  function tone(freq, dur = 0.2, type = "triangle", vol = 0.1, delay = 0) {
    if (!soundOn) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === "suspended") audio.resume();
      const t = audio.currentTime + delay, osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    } catch { }
  }
  function toggleSound() {
    soundOn = !soundOn;
    store.set("game-sound", soundOn);
    if (soundOn) tone(660, 0.12, "sine", 0.08);
  }

  function hueShift([r, g, b], deg) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let l = (max + min) / 2, s = 0, hue = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      hue = 60 * (max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
    }
    s = Math.max(s, 0.6); l = Math.min(0.66, Math.max(0.5, l));
    hue = (hue + deg + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((hue / 60) % 2) - 1)), m = l - c / 2;
    const [r1, g1, b1] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
    return [r1 + m, g1 + m, b1 + m].map((v) => Math.round(v * 255));
  }
  const textPx = (weight, size, mono = false) =>
    `${weight} ${Math.round(size)}px ${mono ? "ui-monospace, Consolas, monospace" : "ui-sans-serif, system-ui, sans-serif"}`;

  function drawGameOver(line) {
    const boxW = Math.min(W - 24, 460);
    ctx.fillStyle = light ? "rgba(255,255,255,0.78)" : "rgba(0,0,0,0.62)";
    ctx.beginPath();
    ctx.roundRect?.(W / 2 - boxW / 2, H / 2 - Math.min(64, W / 9) - 18, boxW, Math.min(64, W / 9) + 72, 16);
    ctx.fill();
    ctx.fillStyle = `rgba(${ink.join(",")},0.95)`;
    ctx.textAlign = "center";
    ctx.font = `700 ${Math.min(64, W / 9)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.fillText("Game over", W / 2, H / 2 - 10);
    ctx.font = `500 16px ui-monospace, Consolas, monospace`;
    ctx.fillStyle = `rgba(${ink.join(",")},0.7)`;
    ctx.fillText(line, W / 2, H / 2 + 26);
  }

  const PIECES = [
    { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    { size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
    { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
  ];
  const LINE_POINTS = [0, 100, 300, 500, 800];

  function createBlocks() {
    const top = playTop(), bottom = rows - Math.ceil(40 / cell) - 1;
    const BW = Math.min(12, cols - 4);
    const BH = Math.max(8, Math.min(22, bottom - top + 1));
    const ox = Math.floor((cols - BW) / 2), oy = top + Math.floor((bottom - top + 1 - BH) / 2);
    const board = new Uint8Array(BW * BH);
    let bag = [], piece = null, next = null;
    let score = 0, lines = 0, level = 1, over = false, acc = 0, flashT = 0;
    let best = store.get("blocks-best", 0);
    heat.fill(0);

    const draw = () => {
      if (!bag.length) bag = shuffle(PIECES.map((_, k) => k));
      return bag.pop();
    };
    const fits = (cells, px, py) => cells.every(([x, y]) => {
      const bx = px + x, by = py + y;
      return bx >= 0 && bx < BW && by < BH && (by < 0 || !board[by * BW + bx]);
    });
    const spawn = () => {
      const kind = next ?? draw();
      next = draw();
      const p = PIECES[kind];
      piece = { kind, cells: p.cells.map(([x, y]) => [x, y]), x: Math.floor((BW - p.size) / 2), y: kind === 0 ? -1 : 0 };
      if (!fits(piece.cells, piece.x, piece.y)) end();
    };
    const end = () => {
      over = true;
      tone(196, 0.25, "square", 0.05); tone(147, 0.45, "square", 0.05, 0.2);
      if (score > best) { best = score; store.set("blocks-best", best); }
      setArcadeHud(score, best, "Game over · Leertaste: nochmal · Esc: beenden");
      emit("pf:gameover", score);
    };
    const speed = () => Math.max(0.07, 0.75 * Math.pow(0.86, level - 1));
    const ghostY = () => { let y = piece.y; while (fits(piece.cells, piece.x, y + 1)) y++; return y; };

    const lock = () => {
      for (const [x, y] of piece.cells) {
        const by = piece.y + y;
        if (by < 0) { end(); return; }
        board[by * BW + piece.x + x] = 1;
      }
      let cleared = 0;
      for (let y = BH - 1; y >= 0; y--) {
        let full = true;
        for (let x = 0; x < BW; x++) if (!board[y * BW + x]) { full = false; break; }
        if (!full) continue;
        cleared++;
        for (let x = 0; x < BW; x++) heat[idx(ox + x, oy + y)] = 1;
        board.copyWithin(BW, 0, y * BW);
        board.fill(0, 0, BW);
        y++;
      }
      if (cleared) {
        score += LINE_POINTS[cleared] * level;
        lines += cleared;
        const up = 1 + Math.floor(lines / 10) > level;
        level = 1 + Math.floor(lines / 10);
        for (let k = 0; k < cleared + 1; k++) tone(523 * Math.pow(1.26, k), 0.14, "triangle", 0.08, k * 0.07);
        if (up) { tone(784, 0.2, "sine", 0.08, 0.35); tone(1046, 0.3, "sine", 0.08, 0.45); }
        flashT = 0.35;
      } else {
        tone(150, 0.07, "square", 0.035);
      }
      setArcadeHud(score, best);
      spawn();
    };
    const fall = () => {
      if (fits(piece.cells, piece.x, piece.y + 1)) { piece.y++; return true; }
      lock();
      return false;
    };

    setArcadeHud(score, best, W < 640
      ? "Ziehen bewegt · Tippen dreht · nach unten wischen lässt fallen"
      : "← → bewegen · ↑ drehen · ↓ schneller · Leertaste fallen lassen · M Ton · Esc beendet");
    spawn();

    return {
      id: "blocks", label: "Blockstapel",
      get over() { return over; },
      update(dt) {
        if (flashT > 0) flashT -= dt;
        if (over) return false;
        acc += dt;
        const step = speed();
        while (acc >= step && !over) { acc -= step; fall(); }
        return false;
      },
      move(dx) {
        if (!over && fits(piece.cells, piece.x + dx, piece.y)) piece.x += dx;
      },
      rotate() {
        if (over) return;
        const s = PIECES[piece.kind].size;
        const turned = piece.cells.map(([x, y]) => [s - 1 - y, x]);
        for (const [kx, ky] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]]) {
          if (fits(turned, piece.x + kx, piece.y + ky)) {
            piece.cells = turned; piece.x += kx; piece.y += ky;
            tone(440, 0.05, "triangle", 0.04);
            return;
          }
        }
      },
      softDrop() {
        if (over) return;
        if (fall()) { score += 1; setArcadeHud(score, best); }
        acc = 0;
      },
      hardDrop() {
        if (over) return;
        const y = ghostY();
        score += (y - piece.y) * 2;
        piece.y = y;
        acc = 0;
        lock();
      },
      stat: () => `Score ${fmt(score)} · Zeilen ${lines} · Level ${level}`,
      draw() {
        const a = accent.join(",");
        const panel = (x, y, w, hh) => {
          ctx.fillStyle = light ? "rgba(255,255,255,0.7)" : "rgba(8,12,20,0.72)";
          ctx.beginPath();
          ctx.roundRect?.(x * cell - 6, y * cell - 6, w * cell + 12, hh * cell + 12, 10);
          ctx.fill();
          ctx.strokeStyle = `rgba(${a},0.45)`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        };
        panel(ox, oy, BW, BH);
        ctx.fillStyle = `rgba(${ink.join(",")},${light ? 0.06 : 0.04})`;
        for (let x = 1; x < BW; x++) ctx.fillRect((ox + x) * cell - 0.5, oy * cell, 1, BH * cell);
        if (flashT > 0) {
          ctx.fillStyle = `rgba(${a},${(flashT / 0.35) * 0.18})`;
          ctx.fillRect(ox * cell, oy * cell, BW * cell, BH * cell);
        }
        drawCells((i) => heat[i] * 0.8);
        for (let i = 0; i < board.length; i++) if (board[i]) drawCell(ox + (i % BW), oy + ((i / BW) | 0), 0.72);
        if (!over) {
          const gy = ghostY();
          ctx.strokeStyle = `rgba(${a},0.6)`;
          ctx.lineWidth = 1.5;
          for (const [x, y] of piece.cells) if (gy + y >= 0) {
            drawCell(ox + piece.x + x, oy + gy + y, 0.16);
            ctx.strokeRect((ox + piece.x + x) * cell + 2.5, (oy + gy + y) * cell + 2.5, cell - 5, cell - 5);
          }
          for (const [x, y] of piece.cells) if (piece.y + y >= 0) drawCell(ox + piece.x + x, oy + piece.y + y, 1, true);
        }
        const label = (text, x, y, size = 11, alpha = 0.6, weight = 600) => {
          ctx.fillStyle = `rgba(${ink.join(",")},${alpha})`;
          ctx.font = textPx(weight, size, true);
          ctx.fillText(text, x, y);
        };
        ctx.textAlign = "left";
        const nx = ox + BW + 2;
        if (nx + 5 <= cols) {
          panel(nx, oy, 5, 4);
          label("NÄCHSTES", nx * cell, oy * cell + 14);
          const p = PIECES[next];
          const shift = (5 - p.size) / 2;
          ctx.save();
          ctx.translate(shift * cell, (p.size === 4 ? 0.5 : 1) * cell);
          for (const [x, y] of p.cells) drawCell(nx + x, oy + 1 + y, 0.85);
          ctx.restore();
        } else {
          const m = Math.round(cell * 0.42), px = (ox + BW) * cell - 4 * m - 6, py = oy * cell + 6;
          ctx.fillStyle = `rgba(${a},0.75)`;
          for (const [x, y] of PIECES[next].cells) ctx.fillRect(px + x * m + 1, py + y * m + 1, m - 2, m - 2);
          label(`L${level} · ${lines} Z.`, ox * cell + 4, oy * cell + 14, 11, 0.6);
        }
        const lx = ox - 7;
        if (lx >= 1) {
          panel(lx, oy, 5, 6);
          label("LEVEL", lx * cell, oy * cell + 14);
          label(String(level), lx * cell, oy * cell + 14 + cell * 1.6, cell * 1.2, 0.95, 700);
          label("ZEILEN", lx * cell, oy * cell + 14 + cell * 3);
          label(String(lines), lx * cell, oy * cell + 14 + cell * 4.6, cell * 1.2, 0.95, 700);
          ctx.fillStyle = `rgba(${ink.join(",")},0.12)`;
          ctx.fillRect(lx * cell, (oy + 5.5) * cell, 5 * cell, 4);
          ctx.fillStyle = `rgb(${a})`;
          ctx.fillRect(lx * cell, (oy + 5.5) * cell, 5 * cell * ((lines % 10) / 10), 4);
        }
        if (over) drawGameOver(`Score ${fmt(score)}  ·  Leertaste = nochmal`);
      },
    };
  }

  const SIGNAL_DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const SIGNAL_GLYPHS = ["↑", "→", "↓", "←"];
  const SIGNAL_KEYS = ["W", "D", "S", "A"];
  const SIGNAL_HUES = [0, 90, 180, 270];
  const SIGNAL_NOTES = [392, 494, 587, 330];

  function createSignal() {
    const top = playTop() * cell + 10, bottom = H - (W < 640 ? 40 : 60);
    const avail = Math.max(260, bottom - top);
    const P = Math.round(Math.max(68, Math.min(132, W * 0.24, (avail - 70) / 3.4)));
    const G = Math.round(P * 0.16);
    const cx = W / 2, cy = top + (avail - 70) / 2;
    const pads = SIGNAL_DIRS.map(([dx, dy]) => ({ x: cx + dx * (P + G) - P / 2, y: cy + dy * (P + G) - P / 2 }));
    const seq = [];
    let phase = "intro", t = 1.3, showIdx = 0, showOn = false, pos = 0;
    let lit = -1, litT = 0, litMax = 1, wrong = -1, right = -1, successT = 0, shake = 0;
    let score = 0, over = false;
    const ripples = [];
    let best = store.get("signal-best", 0);
    heat.fill(0);

    const watchHint = "Zuschauen und merken …";
    const playHint = W < 640 ? "Du bist dran: Felder antippen" : "Du bist dran: Pfeiltasten / WASD oder anklicken · M Ton · Esc beendet";
    setArcadeHud(score, best, "Gleich geht's los …");

    const nextRound = () => {
      seq.push((Math.random() * 4) | 0);
      phase = "show"; showIdx = 0; showOn = false; t = 0.45;
      setArcadeHud(score, best, watchHint);
    };
    const flash = (k, time) => {
      lit = k; litT = litMax = time;
      ripples.push({ k, t: 0 });
      tone(SIGNAL_NOTES[k], Math.max(0.2, time), "triangle", 0.12);
    };
    const fail = (k) => {
      over = true; phase = "over"; wrong = k; right = seq[pos]; shake = 1;
      tone(110, 0.55, "sawtooth", 0.06); tone(82, 0.6, "sawtooth", 0.05, 0.12);
      if (score > best) { best = score; store.set("signal-best", best); }
      setArcadeHud(score, best, "Daneben! Das richtige Feld blinkt · Leertaste: nochmal · Esc: beenden");
      emit("pf:gameover", score);
    };

    return {
      id: "signal", label: "Signalfolge",
      get over() { return over; },
      update(dt) {
        if (litT > 0 && (litT -= dt) <= 0) lit = -1;
        if (successT > 0) successT -= dt;
        if (shake > 0) shake = Math.max(0, shake - dt * 2.5);
        for (const r of ripples) r.t += dt;
        while (ripples.length && ripples[0].t > 0.7) ripples.shift();
        if (over || phase === "input") return false;
        if ((t -= dt) > 0) return false;
        if (phase === "intro" || phase === "wait") { nextRound(); return false; }
        const on = Math.max(0.26, 0.6 - seq.length * 0.025);
        if (showOn) { showOn = false; showIdx++; t = on * 0.45; return false; }
        if (showIdx >= seq.length) {
          phase = "input"; pos = 0;
          setArcadeHud(score, best, playHint);
          return false;
        }
        flash(seq[showIdx], on);
        showOn = true; t = on;
        return false;
      },
      press(k) {
        if (over || phase !== "input" || k < 0) return;
        if (seq[pos] !== k) { fail(k); return; }
        flash(k, 0.22);
        if (++pos === seq.length) {
          score = seq.length;
          if (score > best) { best = score; store.set("signal-best", best); }
          phase = "wait"; t = 1; successT = 0.7;
          tone(784, 0.14, "sine", 0.07, 0.18); tone(1046, 0.22, "sine", 0.07, 0.28);
          setArcadeHud(score, best, score > 0 && score % 5 === 0 ? `Stark, ${score} am Stück! Weiter geht's …` : "Richtig! Die Folge wird länger …");
        }
      },
      turn(dx, dy) { this.press(SIGNAL_DIRS.findIndex(([x, y]) => x === dx && y === dy)); },
      pressAt(px, py) {
        this.press(pads.findIndex((p) => px >= p.x && px < p.x + P && py >= p.y && py < p.y + P));
      },
      toggleSound,
      stat: () => `Runde ${Math.max(1, seq.length)} · Best ${best}`,
      draw() {
        const now = performance.now();
        const colors = SIGNAL_HUES.map((d) => hueShift(accent, d).join(","));
        const inkC = ink.join(",");
        ctx.save();
        ctx.translate(Math.sin(now / 22) * 7 * shake, 0);

        pads.forEach((p, k) => {
          let c = colors[k], e = 0;
          if (k === lit) e = 0.55 + 0.45 * (litT / litMax);
          if (successT > 0) e = Math.max(e, (successT / 0.7) * 0.6);
          if (over && k === right) e = 0.5 + 0.5 * Math.sin(now / 110);
          if (over && k === wrong) { c = "255,84,96"; e = Math.max(e, 0.75); }
          const s = 1 + 0.05 * e, w = P * s, x = p.x + P / 2 - w / 2, y = p.y + P / 2 - w / 2;
          ctx.beginPath();
          ctx.roundRect?.(x, y, w, w, P * 0.2);
          ctx.fillStyle = light ? `rgba(255,255,255,0.75)` : `rgba(8,12,20,0.75)`;
          ctx.fill();
          ctx.fillStyle = `rgba(${c},${0.14 + 0.8 * e})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(${c},${0.55 + 0.45 * e})`;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = e > 0.4 ? `rgba(255,255,255,0.95)` : `rgba(${c},0.95)`;
          ctx.font = textPx(700, P * 0.38);
          ctx.fillText(SIGNAL_GLYPHS[k], p.x + P / 2, p.y + P / 2);
          if (W >= 640) {
            ctx.font = textPx(600, 11, true);
            ctx.fillStyle = `rgba(${inkC},${0.35 + 0.4 * e})`;
            ctx.fillText(SIGNAL_KEYS[k], p.x + P - 14, p.y + P - 13);
          }
        });

        for (const r of ripples) {
          const q = r.t / 0.7, p = pads[r.k], grow = q * P * 0.45;
          ctx.beginPath();
          ctx.roundRect?.(p.x - grow, p.y - grow, P + grow * 2, P + grow * 2, P * 0.2 + grow);
          ctx.strokeStyle = `rgba(${colors[r.k]},${(1 - q) * 0.55})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        const R = P * 0.4;
        const done = phase === "input" ? pos / seq.length
          : phase === "show" ? (showIdx + (showOn ? 1 : 0)) / Math.max(1, seq.length)
          : phase === "wait" ? 1 : 0;
        ctx.lineCap = "round";
        ctx.lineWidth = 5;
        ctx.strokeStyle = `rgba(${inkC},0.12)`;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        if (done > 0) {
          ctx.strokeStyle = phase === "show" ? `rgba(${inkC},0.6)` : `rgb(${accent.join(",")})`;
          ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * done); ctx.stroke();
        }
        ctx.lineCap = "butt";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = `rgba(${inkC},0.95)`;
        ctx.font = textPx(700, R * 0.85, true);
        ctx.fillText(String(Math.max(1, seq.length)), cx, cy - R * 0.08);
        ctx.font = textPx(600, Math.max(9, R * 0.22), true);
        ctx.fillStyle = `rgba(${inkC},0.5)`;
        ctx.fillText("RUNDE", cx, cy + R * 0.48);

        const sy = Math.min(H - 36, cy + P * 1.5 + G + 34);
        const status = phase === "intro" ? "Bereit?" : phase === "show" ? "Zuschauen …"
          : phase === "input" ? `Du bist dran · ${pos} / ${seq.length}` : phase === "wait" ? "Richtig!"
          : `Daneben · ${score} ${score === 1 ? "Runde" : "Runden"} geschafft · ${W < 640 ? "Tippen" : "Leertaste"} = nochmal`;
        ctx.font = textPx(600, 15, true);
        ctx.fillStyle = phase === "wait" ? `rgb(${accent.join(",")})` : over ? "rgb(255,96,108)" : `rgba(${inkC},0.8)`;
        ctx.fillText(status, cx, sy);
        if (seq.length && seq.length <= 24) {
          const gap = 14, x0 = cx - ((seq.length - 1) * gap) / 2;
          seq.forEach((k, i) => {
            const filled = phase === "input" || phase === "over" ? i < pos : phase === "wait" ? true : i < showIdx + (showOn ? 1 : 0);
            ctx.beginPath();
            ctx.arc(x0 + i * gap, sy + 22, 4, 0, Math.PI * 2);
            ctx.fillStyle = filled ? `rgb(${phase === "show" ? colors[k] : accent.join(",")})` : `rgba(${inkC},0.18)`;
            ctx.fill();
          });
        }
        ctx.textBaseline = "alphabetic";
        ctx.restore();
      },
    };
  }

  const ARCADE = { snake: createSnake, blocks: createBlocks, signal: createSignal };

  let tool = "pen", hover = null, drawing = null;

  function createEditor(seed) {
    let cur = new Uint8Array(n), nxt = new Uint8Array(n);
    heat.fill(0);
    let running = true, gen = 0, acc = 0, pop = 0, speed = 10, touched = false;
    const touch = () => { if (!touched) { touched = true; emit("pf:egg", "life"); } };
    const recount = () => { pop = 0; for (let i = 0; i < n; i++) pop += cur[i]; };
    const stamp = (cells, ox, oy) => {
      for (const [x, y] of cells) {
        const cx = ox + x, cy = oy + y;
        if (cx >= 0 && cy >= 0 && cx < cols && cy < rows) { cur[idx(cx, cy)] = 1; heat[idx(cx, cy)] = 1; }
      }
      recount();
    };
    if (seed?.length === n) cur.set(seed);
    else {
      const top = Math.ceil(150 / cell);
      if (cols >= 40 && rows - top > 12) stamp(PATTERNS.gun.cells, Math.max(1, (cols >> 1) - 18), top + 1);
      else for (let k = 0; k < 4; k++) stamp(PATTERNS.glider.cells, 2 + k * 6, top + k * 3);
    }
    recount();
    const step = () => {
      pop = lifeStep(cur, nxt);
      [cur, nxt] = [nxt, cur];
      gen++;
    };
    return {
      id: "editor", label: "Game of Life · Editor",
      get running() { return running; },
      get speed() { return speed; },
      setSpeed(v) { speed = Math.max(1, Math.min(30, v)); },
      setRunning(v) { running = v; },
      step() { step(); },
      clear() { cur.fill(0); heat.fill(0); gen = 0; pop = 0; },
      random() { for (let i = 0; i < n; i++) cur[i] = Math.random() < 0.22 ? 1 : 0; gen = 0; recount(); touch(); },
      get: (i) => cur[i],
      set(i, v) {
        if (cur[i] === v) return;
        cur[i] = v; pop += v ? 1 : -1;
        if (v) heat[i] = 1;
        touch();
      },
      stamp(cells, x, y) { stamp(cells, x, y); touch(); },
      update(dt) {
        if (!running) return false;
        acc += dt;
        const period = 1 / speed;
        while (acc >= period) { acc -= period; step(); }
        return false;
      },
      stat: () => `Generation ${gen} · ${fmt(pop)} Zellen`,
      hud: () => [gen, pop],
      draw() {
        drawCells((i) => (cur[i] ? 0.6 + heat[i] * 0.4 : heat[i] * 0.1));
        if (!hover) return;
        ctx.globalAlpha = 0.45;
        if (tool === "pen") {
          ctx.strokeStyle = `rgb(${ink.join(",")})`;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(hover.x * cell + 1.5, hover.y * cell + 1.5, cell - 3, cell - 3);
        } else {
          const { cells } = PATTERNS[tool];
          const [pw, ph] = patternSize(cells);
          const ox = hover.x - (pw >> 1), oy = hover.y - (ph >> 1);
          ctx.fillStyle = `rgb(${ink.join(",")})`;
          for (const [x, y] of cells) ctx.fillRect((ox + x) * cell + 3, (oy + y) * cell + 3, cell - 6, cell - 6);
        }
        ctx.globalAlpha = 1;
      },
    };
  }

  function drawCell(x, y, alpha, glow = false) {
    const gap = cell > 18 ? 2 : 1.5;
    if (!game && quiet[idx(x, y)]) alpha *= quietAlpha;
    ctx.fillStyle = `rgb(${(glow ? ink : accent).join(",")})`;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillRect(x * cell + gap, y * cell + gap, cell - gap * 2, cell - gap * 2);
    ctx.globalAlpha = 1;
  }

  function drawCells(alphaAt) {
    const gap = cell > 18 ? 2 : 1.5;
    const size = cell - gap * 2;
    ctx.fillStyle = `rgb(${accent.join(",")})`;
    for (let i = 0; i < n; i++) {
      const a = alphaAt(i) * (quiet[i] && !game ? quietAlpha : 1);
      if (a < 0.012) continue;
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillRect((i % cols) * cell + gap, ((i / cols) | 0) * cell + gap, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = `rgb(${accent.join(",")})`;
    (game || mode)?.draw();
  }

  function startMode(id, option) {
    if (!n) return;
    if (!SEQUENCE.includes(id)) id = "maze";
    if (id === "maze" || id === "prim") { maze = createMaze(id === "maze" ? "dfs" : "prim"); mode = maze; }
    else if (id === "astar") mode = createAStar(readyMaze("dfs"));
    else if (id === "bfs") mode = createBFS(readyMaze("prim"));
    else if (id === "flock") mode = createFlock();
    else if (id === "life") mode = createLife();
    else if (id === "langton") mode = createLangton();
    else if (id === "sort") mode = createSort(option);
    else if (id === "rule") mode = createRule();
    seqIndex = SEQUENCE.indexOf(id);
    if (!game) {
      label.textContent = mode.label;
      stat.textContent = mode.stat();
    }
    syncMenu();
  }

  function nextMode() {
    startMode(SEQUENCE[(seqIndex + 1) % SEQUENCE.length]);
    if (paused || !running()) render();
  }

  function setMode(id, option) {
    if (game) stopGame();
    startMode(id, option);
    if (reducedMotion()) {
      mode.finish();
      heat.fill(0);
      stat.textContent = mode.stat();
      if (!paused) setPaused(true);
    }
    render();
  }

  const running = () => visible && !document.hidden && !(paused && !game);

  function frame(now) {
    raf = 0;
    if (!running()) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const decay = Math.exp(-dt * 2.4);
    for (let i = 0; i < n; i++) if (heat[i]) heat[i] = heat[i] > 0.01 ? heat[i] * decay : 0;
    if (game) {
      if (!paused || game.id === "editor") game.update(dt);
      if (game.over && !game.overAt) game.overAt = now;
    } else if (mode && mode.update(dt)) {
      nextMode();
    }
    render();
    if ((statTimer += dt) > 0.2) {
      statTimer = 0;
      stat.textContent = (game || mode)?.stat() ?? "";
      if (game?.id === "editor") syncLifeHud();
    }
    raf = requestAnimationFrame(frame);
  }

  function loop() {
    if (!raf && running()) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function setPaused(value) {
    paused = value;
    dock.classList.toggle("is-paused", paused);
    pauseBtn.setAttribute("aria-label", paused ? "Animation fortsetzen" : "Animation pausieren");
    pauseBtn.title = paused ? "Fortsetzen" : "Pause";
    if (!paused) loop();
  }

  function startGame(kind) {
    if (!n) return;
    if (scrollY > 10) scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
    const seed = kind === "editor" && mode?.id === "life" ? mode.cells() : null;
    if (game) endGame(false);
    else resumeId = mode?.id || "maze";
    closeMenu();
    game = kind in ARCADE ? ARCADE[kind]() : createEditor(seed);
    hero.classList.add("is-playing");
    hero.classList.toggle("is-editing", kind === "editor");
    snakeHud.hidden = !(kind in ARCADE);
    lifeHud.hidden = kind !== "editor";
    label.textContent = game.label;
    tool = "pen"; hover = null; drawing = null;
    if (kind === "editor") {
      if (lifeSpeed) { lifeSpeed.value = "10"; syncSpeed(); }
      setPanel(true);
      syncLifeHud();
      $("#life-play")?.focus({ preventScroll: true });
    }
    else document.activeElement?.blur?.();
    setPaused(false);
    emit("pf:game", kind);
    loop();
  }

  function endGame(restart = true) {
    if (!game) return;
    game = null;
    drawing = null; hover = null;
    hero.classList.remove("is-playing", "is-editing");
    snakeHud.hidden = true;
    lifeHud.hidden = true;
    emit("pf:game", null);
    if (restart) {
      startMode(resumeId);
      loop();
    }
  }
  const stopGame = () => endGame(true);

  const lifePlay = $("#life-play");
  const lifeSpeed = $("#life-speed");
  const lifeSpeedOut = $("#life-speed-value");
  const lifeBubble = $("#life-bubble");
  const lifeHeld = $("#life-held");
  const lifeTools = $("#life-tools");

  const glyph = (cells) => {
    const [w, hh] = patternSize(cells);
    return svg("svg", { class: "life-tool__glyph", viewBox: `0 0 ${w} ${hh}`, fill: "currentColor", "aria-hidden": "true" },
      ...cells.map(([x, y]) => svg("rect", { x, y, width: 0.84, height: 0.84, rx: 0.15 })));
  };
  const toolButtons = [
    h("button", { class: "life-tool", type: "button", dataset: { tool: "pen" }, onclick: () => selectTool("pen") },
      svg("svg", { class: "life-tool__icon", "aria-hidden": "true" }, svg("use", { href: "assets/icons.svg#i-pen" })), "Stift"),
    ...Object.entries(PATTERNS).map(([id, p]) => h("button", { class: "life-tool", type: "button", dataset: { tool: id }, onclick: () => selectTool(id) },
      glyph(p.cells), p.name)),
  ];
  lifeTools?.replaceChildren(...toolButtons);

  function selectTool(id) {
    tool = id in PATTERNS ? id : "pen";
    syncLifeHud();
  }
  function setPanel(open) {
    lifeHud.classList.toggle("is-open", open);
    lifeBubble?.setAttribute("aria-expanded", String(open));
    lifeBubble?.setAttribute("aria-label", open ? "Werkzeuge einfahren" : "Werkzeuge ausfahren");
    if (!open && lifeHud.querySelector(".life-panel")?.contains(document.activeElement)) lifeBubble?.focus({ preventScroll: true });
  }
  function syncSpeed() {
    if (!lifeSpeed) return;
    if (lifeSpeedOut) lifeSpeedOut.textContent = `${lifeSpeed.value}/s`;
    const pct = ((Number(lifeSpeed.value) - Number(lifeSpeed.min)) / (Number(lifeSpeed.max) - Number(lifeSpeed.min))) * 100;
    lifeSpeed.style.setProperty("--fill-pct", `${pct.toFixed(1)}%`);
  }
  function syncLifeHud() {
    if (game?.id !== "editor") return;
    const [gen, pop] = game.hud();
    $("#life-gen").textContent = fmt(gen);
    $("#life-pop").textContent = fmt(pop);
    lifePlay.setAttribute("aria-pressed", String(game.running));
    lifePlay.setAttribute("aria-label", game.running ? "Pause (Leertaste)" : "Weiterlaufen lassen (Leertaste)");
    lifePlay.classList.toggle("is-running", game.running);
    lifeBubble?.classList.toggle("is-running", game.running);
    for (const btn of toolButtons) btn.setAttribute("aria-pressed", String(btn.dataset.tool === tool));
    if (lifeHeld) {
      lifeHeld.hidden = tool === "pen";
      if (tool !== "pen") lifeHeld.replaceChildren(glyph(PATTERNS[tool].cells), `${PATTERNS[tool].name} in der Hand`, h("kbd", {}, "Esc"));
    }
  }
  lifeBubble?.addEventListener("click", () => setPanel(!lifeHud.classList.contains("is-open")));
  lifeHeld?.addEventListener("click", () => selectTool("pen"));
  lifePlay?.addEventListener("click", () => { if (game?.id === "editor") { game.setRunning(!game.running); syncLifeHud(); } });
  $("#life-random")?.addEventListener("click", () => { if (game?.id === "editor") { game.random(); syncLifeHud(); } });
  $("#life-clear")?.addEventListener("click", () => { if (game?.id === "editor") { game.clear(); syncLifeHud(); } });
  lifeSpeed?.addEventListener("input", () => { syncSpeed(); if (game?.id === "editor") game.setSpeed(Number(lifeSpeed.value)); });
  $("#life-exit")?.addEventListener("click", stopGame);

  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = canvas.getBoundingClientRect();
    mouse = { x: (event.clientX - rect.left) / cell, y: (event.clientY - rect.top) / cell };
  });
  hero.addEventListener("pointerleave", () => { mouse = null; });

  const cellAt = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) / cell), y = Math.floor((event.clientY - rect.top) / cell);
    return x >= 0 && y >= 0 && x < cols && y < rows ? { x, y } : null;
  };
  const paintLine = (x0, y0, x1, y1, value) => {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      game.set(idx(x0, y0), value);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };
  const canRestart = () => !!game?.overAt && performance.now() - game.overAt > 700;
  const onHud = (event) => event.target.closest?.("button, select, input, a, label, .game-hud, .life-dock, .algo-dock");

  const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  document.addEventListener("keydown", (event) => {
    if (!game || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest?.("input, textarea, select, [contenteditable]") || document.querySelector("dialog[open]")) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === "Escape") {
      if (game.id === "editor" && tool !== "pen") { tool = "pen"; syncLifeHud(); return; }
      stopGame();
      return;
    }
    if (game.id in ARCADE) {
      if (key === "m") { toggleSound(); return; }
      if ((key === " " || key === "Enter") && game.over) {
        event.preventDefault();
        if (canRestart()) game = ARCADE[game.id]();
      } else if (game.id === "blocks") {
        const [dx, dy] = KEYS[key] || [0, 0];
        if (key === " ") game.hardDrop();
        else if (dx) game.move(dx);
        else if (dy < 0 || key === "x") game.rotate();
        else if (dy > 0) game.softDrop();
        else return;
        event.preventDefault();
      } else if (KEYS[key]) {
        event.preventDefault();
        if (!event.repeat || game.id === "snake") game.turn(...KEYS[key]);
      }
      return;
    }
    if ((key === " " || key === "Enter") && event.target.closest?.("button, a")) return;
    if (key === " ") { event.preventDefault(); game.setRunning(!game.running); }
    else if (key === "r") game.random();
    else if (key === "c") game.clear();
    else if (key === "+" || key === "-") { game.setSpeed(game.speed + (key === "+" ? 2 : -2)); if (lifeSpeed) { lifeSpeed.value = String(game.speed); syncSpeed(); } }
    else return;
    syncLifeHud();
  });

  let swipe = null;
  hero.addEventListener("pointerdown", (event) => {
    if (game?.id === "snake" || game?.id === "blocks") {
      if (onHud(event)) return;
      swipe = { x: event.clientX, y: event.clientY, lastX: event.clientX, moved: false, id: event.pointerId };
      if (game.id === "blocks") hero.setPointerCapture?.(event.pointerId);
      return;
    }
    if (game?.id === "signal") {
      if (onHud(event)) return;
      if (game.over) { if (canRestart()) game = createSignal(); return; }
      const rect = canvas.getBoundingClientRect();
      game.pressAt(event.clientX - rect.left, event.clientY - rect.top);
      return;
    }
    if (game?.id !== "editor" || onHud(event)) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const c = cellAt(event);
    if (!c) return;
    event.preventDefault();
    setPanel(false);
    if (tool !== "pen") {
      const [pw, ph] = patternSize(PATTERNS[tool].cells);
      game.stamp(PATTERNS[tool].cells, c.x - (pw >> 1), c.y - (ph >> 1));
      syncLifeHud();
      return;
    }
    const value = game.get(idx(c.x, c.y)) ? 0 : 1;
    game.set(idx(c.x, c.y), value);
    drawing = { value, x: c.x, y: c.y, id: event.pointerId };
    hero.setPointerCapture?.(event.pointerId);
  });
  hero.addEventListener("pointermove", (event) => {
    if (game?.id === "blocks" && swipe && event.pointerId === swipe.id && !game.over) {
      while (Math.abs(event.clientX - swipe.lastX) >= cell) {
        const dx = Math.sign(event.clientX - swipe.lastX);
        game.move(dx);
        swipe.lastX += dx * cell;
        swipe.moved = true;
      }
      return;
    }
    if (game?.id !== "editor") return;
    const c = onHud(event) ? null : cellAt(event);
    hover = event.pointerType === "mouse" ? c : null;
    if (drawing && c && event.pointerId === drawing.id) {
      paintLine(drawing.x, drawing.y, c.x, c.y, drawing.value);
      drawing.x = c.x; drawing.y = c.y;
    }
  });
  const endDraw = () => { drawing = null; };
  hero.addEventListener("contextmenu", (event) => {
    if (game?.id !== "editor" || tool === "pen" || onHud(event)) return;
    event.preventDefault();
    selectTool("pen");
  });
  hero.addEventListener("pointercancel", endDraw);
  hero.addEventListener("pointerleave", () => { hover = null; });
  hero.addEventListener("pointerup", (event) => {
    endDraw();
    if (!swipe || !(game?.id === "snake" || game?.id === "blocks")) return;
    const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
    const moved = swipe.moved;
    swipe = null;
    if (game.over) { if (canRestart() && Math.hypot(dx, dy) < 12 && !event.target.closest("button")) game = ARCADE[game.id](); return; }
    if (game.id === "blocks") {
      if (dy > cell * 3 && dy > Math.abs(dx) * 1.5) game.hardDrop();
      else if (!moved && Math.hypot(dx, dy) < 12) game.rotate();
      return;
    }
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) game.turn(Math.sign(dx), 0);
    else game.turn(0, Math.sign(dy));
  });

  const menu = $("#algo-menu");
  const menuToggle = $("#algo-menu-toggle");
  const sortChips = SORT_NAMES.map((name) => h("button", {
    class: "algo-menu__chip", type: "button", dataset: { sort: name },
    onclick: () => { setMode("sort", name); closeMenu(); menuToggle?.focus(); },
  }, name.replace(/sort.*$/i, "").replace(/-$/, "") || name));
  const menuItems = ALGORITHMS.map((a) => h("li", {},
    h("button", { class: "algo-menu__item", type: "button", dataset: { algo: a.id }, onclick: () => { setMode(a.id); closeMenu(); menuToggle?.focus(); } },
      h("b", {}, a.title), h("small", {}, a.hint)),
    a.id === "sort" ? h("div", { class: "algo-menu__chips", role: "group", "aria-label": "Sortierverfahren wählen" }, sortChips) : null,
  ));
  menu?.querySelector("ul")?.replaceChildren(...menuItems);
  function syncMenu() {
    for (const chip of sortChips) {
      if (mode?.id === "sort" && mode.sortName === chip.dataset.sort) chip.setAttribute("aria-current", "true");
      else chip.removeAttribute("aria-current");
    }
    for (const li of menuItems) {
      const btn = li.firstChild;
      if (btn.dataset.algo === mode?.id) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    }
  }
  function closeMenu() {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    menuToggle?.setAttribute("aria-expanded", "false");
  }
  menuToggle?.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
    if (open) (menu.querySelector("[aria-current]") || menu.querySelector("button"))?.focus();
  });
  menu?.addEventListener("keydown", (event) => {
    const buttons = [...menu.querySelectorAll("button")];
    const i = buttons.indexOf(document.activeElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      buttons[(i + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length]?.focus();
    } else if (event.key === "Escape") {
      event.stopPropagation();
      closeMenu();
      menuToggle?.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (menu && !menu.hidden && !event.target.closest?.("#algo-menu, #algo-menu-toggle")) closeMenu();
  });

  $("#snake-exit").addEventListener("click", stopGame);
  $("#algo-snake").addEventListener("click", () => startGame("snake"));
  $("#algo-life")?.addEventListener("click", () => startGame("editor"));
  $("#algo-blocks")?.addEventListener("click", () => startGame("blocks"));
  $("#algo-signal")?.addEventListener("click", () => startGame("signal"));
  $("#algo-next").addEventListener("click", () => {
    if (game) stopGame();
    else nextMode();
  });
  pauseBtn.addEventListener("click", () => setPaused(!paused));

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) loop();
    else closeMenu();
  }).observe(hero);
  document.addEventListener("visibilitychange", loop);

  let resizeTimer;
  new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (resize()) {
        maze = null;
        if (game) startGame(game.id);
        else startMode(mode?.id || "maze");
      }
      render();
    }, 120);
  }).observe(canvas);

  const recolor = () => { readColors(); render(); };
  document.addEventListener("pf:theme", recolor);
  document.addEventListener("pf:accent", recolor);
  document.addEventListener("pf:motion", (event) => setPaused(!!event.detail));

  resize();
  readColors();
  startMode("maze");
  if (reducedMotion()) {
    mode = createAStar(readyMaze("dfs"));
    mode.finish();
    seqIndex = SEQUENCE.indexOf("astar");
    label.textContent = mode.label;
    stat.textContent = mode.stat();
    heat.fill(0);
    syncMenu();
    setPaused(true);
    render();
  } else {
    loop();
  }

  initTyper();

  return {
    startSnake: () => startGame("snake"),
    startLife: () => startGame("editor"),
    startBlocks: () => startGame("blocks"),
    startSignal: () => startGame("signal"),
    stopGame,
    nextMode,
    setMode,
    togglePause: () => setPaused(!paused),
    get playing() { return !!game; },
    get modeId() { return mode?.id; },
  };
}

function initTyper() {
  const el = $("#typer");
  const words = (el?.dataset.words || "").split("|").filter(Boolean);
  if (!el || words.length < 2) return;
  if (reducedMotion()) { el.textContent = words[0]; return; }
  let w = 0, c = words[0].length, deleting = true, wait = 1800;
  const tick = () => {
    const word = words[w];
    if (wait > 0) { const d = wait; wait = 0; return setTimeout(tick, d); }
    if (deleting) {
      c--;
      if (c <= 0) { deleting = false; w = (w + 1) % words.length; }
    } else {
      c++;
      if (c >= words[w].length) { deleting = true; wait = 1800; }
    }
    el.textContent = (deleting ? word : words[w]).slice(0, Math.max(0, c));
    setTimeout(tick, deleting ? 40 : 75);
  };
  setTimeout(tick, 1200);
}
