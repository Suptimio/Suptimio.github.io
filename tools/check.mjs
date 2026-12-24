// Prüft die gebaute Seite: aktuell, Verweise und Bilder vorhanden, Verknüpfungen gültig, Suche findet das Richtige.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as content from "../content/index.js";
import { period } from "../js/lib/period.js";
import { distance } from "../js/lib/distance.js";
import { contours } from "../js/map/contour.js";
import { createLand } from "../js/map/land.js";
import { createRandom } from "../js/map/noise.js";
import { createRoutes, measure } from "../js/map/route.js";
import { createTown } from "../js/map/town.js";
import { createSearch, entriesFrom } from "../js/lib/search.js";
import { output, read } from "./build.mjs";

const page = await read("index.html");
assert.equal(page, output, 'index.html ist nicht aktuell. Bitte "npm run build" ausführen.');

const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, "Eine id kommt doppelt vor");
for (const { id } of content.layers) assert.ok(page.includes(`data-layer="${id}"`), `Schalter fehlt: ${id}`);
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

assert.equal(first("marching squares"), "Höhenlinien");
assert.equal(first("bäume"), "Wald");
for (const [a, b, steps] of [["javascirpt", "javascript", 1], ["", "git", 3], ["kitten", "sitting", 3], ["git", "git", 0]]) assert.equal(distance(a, b), steps);

// Gelände: dieselbe Zahl ergibt dasselbe Land, unten liegt Meer, hinter Text ist es fast eben.
const flat = { left: 100, right: 500, top: 900, bottom: 1200 };
const world = { width: 800, height: 4000, coast: 3400, seed: 2026, flats: [flat] };
const land = createLand(world), again = createLand(world), other = createLand({ ...world, seed: 7 });
const spots = Array.from({ length: 200 }, (_, i) => [(i * 37) % 800, i * 20]);
assert.ok(spots.every(([x, y]) => land.height(x, y) === again.height(x, y)), "Dieselbe Zahl muss dasselbe Land ergeben");
assert.ok(spots.some(([x, y]) => Math.abs(land.height(x, y) - other.height(x, y)) > 50), "Eine andere Zahl muss ein anderes Land ergeben");
assert.ok(spots.filter(([, y]) => y > 3850).every(([x, y]) => land.height(x, y) < 0), "Ganz unten muss Meer sein");
const range = (l) => { const h = []; for (let y = 920; y < 1190; y += 10) for (let x = 120; x < 490; x += 10) h.push(l.height(x, y)); return Math.max(...h) - Math.min(...h); };
assert.ok(range(land) < range(createLand({ ...world, flats: [] })) / 3, "Hinter Text muss es ebener sein");

// Höhenlinien: Auf einem Kegel sind sie Kreise mit bekanntem Radius.
const side = 101, cone = Float32Array.from({ length: side * side }, (_, i) => 100 - Math.hypot(i % side - 50, Math.floor(i / side) - 50) * 2);
let pieces = 0;
contours({ z: cone, cols: side, rows: side, cell: 1 }, 20, (x1, y1, x2, y2, h) => {
  pieces += 1;
  assert.ok(Math.abs(Math.hypot(x1 - 50, y1 - 50) - (100 - h) / 2) < 0.2, "Höhenlinie liegt falsch");
});
assert.ok(pieces > 300);

// A*: findet um eine Mauer herum, und auf freier Fläche den geraden Weg.
const plain = createRoutes({ width: 400, height: 400, cell: 10, land: { height: () => 0 } });
const straight = measure(plain.find([15, 205], [385, 205], (a, b, long) => long));
assert.ok(Math.abs(straight.length - 370) < 1);
const wall = (i) => Math.abs(plain.x(i) - 200) < 11 && plain.y(i) < 350;
const around = plain.find([15, 205], [385, 205], (a, b, long) => long * (wall(b) ? 1000 : 1));
assert.ok(Math.max(...around.map(([, y]) => y)) > 350, "Der Weg läuft durch die Mauer");

// Ort: Häuser überlappen sich nicht und stehen nur, wo gebaut werden darf.
const town = createTown({ x: 300, y: 300, rx: 200, ry: 150, random: createRandom(5), free: (x) => x < 350 });
const local = town.houses.map((h) => ({ ...h, u: h.x * town.cos + h.y * town.sin, v: h.y * town.cos - h.x * town.sin }));
assert.ok(town.houses.length > 40 && town.houses.every((h) => h.x < 350));
for (const [i, a] of local.entries()) for (const b of local.slice(i + 1)) assert.ok(Math.abs(a.u - b.u) >= (a.w + b.w) / 2 || Math.abs(a.v - b.v) >= (a.h + b.h) / 2, "Zwei Häuser überlappen sich");

console.log(`✓ ${ids.length} ids, ${known.size} Einträge, Suche und Landkarte in Ordnung`);
