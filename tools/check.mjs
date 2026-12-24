// Prüft die gebaute Seite: aktuell, Verweise und Bilder vorhanden, Verknüpfungen gültig, Suche findet das Richtige.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as content from "../content/index.js";
import { period } from "../js/lib/period.js";
import { distance } from "../js/lib/distance.js";
import { createSearch, entriesFrom } from "../js/lib/search.js";
import { chainFrom, createBus } from "../js/world/bus.js";
import { createColony } from "../js/world/colony.js";
import { grow } from "../js/world/grow.js";
import { createRandom } from "../js/world/noise.js";
import { createRope, stepRope } from "../js/world/rope.js";
import { shortest } from "../js/world/shortest.js";
import { createSwarm, stepSwarm } from "../js/world/swarm.js";
import { output, read } from "./build.mjs";

const page = await read("index.html");
assert.equal(page, output, 'index.html ist nicht aktuell. Bitte "npm run build" ausführen.');

const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, "Eine id kommt doppelt vor");
for (const { id } of content.triggers) assert.ok(page.includes(`data-trigger="${id}"`) && content.events[id], `Knopf oder Ereignis fehlt: ${id}`);
for (const { when, then } of content.chains) assert.ok(content.events[when] && content.events[then], `Kette mit unbekanntem Ereignis: ${when}, ${then}`);
for (const [, target] of page.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
  if (/^(https:|mailto:|data:)/.test(target)) continue;
  const [path, hash] = target.split("#");
  if (path) assert.ok(existsSync(path), `Datei fehlt: ${path}`);
  else assert.ok(ids.includes(hash), `Ziel fehlt: #${hash}`);
}

const known = new Set([...content.projects, ...content.stations].map((x) => x.id));
for (const { name, in: used = [] } of content.skills.flatMap((s) => s.items)) {
  for (const id of used) assert.ok(known.has(id), `Kenntnis ${name} verweist auf unbekannte id ${id}`);
}
for (const { when, project } of content.automations) assert.ok(known.has(project), `Automatisierung "${when}": unbekanntes Projekt ${project}`);

const find = createSearch(entriesFrom(content, period));
const first = (query) => find(query)[0]?.title;
assert.equal(first("typescript"), "TypeScript");
assert.equal(first("tpyescript"), "TypeScript");
assert.equal(first("java"), "Java");
assert.equal(first("rumaenisch"), "Rumänisch (B1)");
assert.equal(first("mayer"), "Praktikum Softwareentwicklung");
assert.ok(find("team").some((hit) => hit.title === "KITE"));
assert.deepEqual(find("xyzzy"), []);

assert.equal(first("gewitter"), "Blitz");
assert.ok(find("lovelace").length, "Fundstücke müssen in der Suche stehen");
for (const [a, b, steps] of [["javascirpt", "javascript", 1], ["", "git", 3], ["kitten", "sitting", 3], ["git", "git", 0]]) assert.equal(distance(a, b), steps);

// Ereignisse: Wind löst nacheinander die ganze Kette aus, auch bis zur Welle im See, und sie endet.
const heard = [], bus = createBus(content.chains);
bus.on("*", ({ name }) => heard.push(name));
bus.emit("wind");
for (let i = 0; i < 2000; i += 1) bus.step(1);
assert.deepEqual(heard, chainFrom("wind", content.chains));
assert.equal(heard.at(-1), "welle");

// Ameisen: ein kurzer und ein langer Weg zum Futter. Am Ende riecht der kurze stärker.
const random = createRandom(5);
const colony = createColony({ nodes: [{}, {}, {}, {}], edges: [{ a: 0, b: 1, long: 100 }, { a: 1, b: 3, long: 100 }, { a: 0, b: 2, long: 260 }, { a: 2, b: 3, long: 260 }], nest: 0, food: [3], count: 60, random });
for (let i = 0; i < 6000; i += 1) colony.step(1, 1.4);
assert.ok(colony.eaten > 100 && colony.scent[0][0] > colony.scent[0][2] * 1.5, "Die Ameisen finden den kurzen Weg nicht");

// Dijkstra: der Umweg über zwei kurze Kanten schlägt die lange direkte.
const plan = shortest(4, [{ a: 0, b: 2, long: 9 }, { a: 0, b: 1, long: 2 }, { a: 2, b: 1, long: 3 }], 0);
assert.deepEqual([plan.far[2], plan.path(2).map((p) => p.edge), plan.far[3]], [5, [1, 2], Infinity]);

// Baum: jeder Knoten hängt an einem früheren, und am Stamm kommen alle Spitzen zusammen.
const tree = grow({ start: { x: 0, y: 0 }, points: Array.from({ length: 80 }, () => ({ x: (random() - 0.5) * 200, y: -100 - random() * 120 })), step: 8, reach: 90, eat: 14 });
assert.ok(tree.length > 60 && tree.every((n, i) => n.parent < i));
assert.equal(tree[0].tips, tree.filter((n) => !n.kids).length);

// Seil: hängt nach einer Weile gerade nach unten und wird nicht länger.
const rope = createRope(0, 0, 10, 12);
for (let i = 0; i < 400; i += 1) stepRope(rope, { x: 30, y: 0 }, () => [0, 0.3], 1);
assert.ok(Math.abs(rope.at(-1).x - 30) < 3 && Math.abs(rope.at(-1).y - 108) < 6, "Das Seil dehnt sich");

// Schwarm: bleibt bei seinem Platz und flieht vor dem Zeiger.
const swarm = createSwarm(60, { x: 300, y: 300, spread: 100, slow: 1, fast: 3, room: 20, random }), home = { x: 300, y: 300, rx: 150, ry: 150 };
for (let i = 0; i < 600; i += 1) stepSwarm(swarm, { dt: 1, home, scare: [], calm: [] });
assert.ok(swarm.x.every((x, i) => Math.hypot(x - 300, swarm.y[i] - 300) < 600), "Der Schwarm fliegt davon");
const close = () => swarm.x.filter((x, i) => Math.hypot(x - 300, swarm.y[i] - 300) < 80).length, before = close();
for (let i = 0; i < 200; i += 1) stepSwarm(swarm, { dt: 1, home, scare: [{ x: 300, y: 300, reach: 160, force: 1 }], calm: [] });
assert.ok(close() < Math.max(3, before), "Der Schwarm weicht nicht aus");

console.log(`✓ ${ids.length} ids, ${known.size} Einträge, ${content.chains.length} Ketten, Suche und Welt in Ordnung`);
