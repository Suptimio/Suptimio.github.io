// Prüft die gebaute Seite: aktuell, Verweise und Bilder vorhanden, Verknüpfungen gültig, Suche findet das Richtige.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as content from "../content/index.js";
import { period } from "../js/lib/period.js";
import { distance } from "../js/lib/distance.js";
import { circlesOf, contours, resample } from "../js/lib/outline.js";
import { draw, jump, react, seed, steer, swing } from "../js/lib/rules.js";
import { createSearch, entriesFrom } from "../js/lib/search.js";
import { output, read } from "./build.mjs";

const page = await read("index.html");
assert.equal(page, output, 'index.html ist nicht aktuell. Bitte "npm run build" ausführen.');

const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, "Eine id kommt doppelt vor");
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

assert.equal(first("sonnenblume"), "Der Winkel der Sonnenblume");
for (const [a, b, steps] of [["javascirpt", "javascript", 1], ["", "git", 3], ["kitten", "sitting", 3], ["git", "git", 0]]) assert.equal(distance(a, b), steps);
for (const { id, params } of content.pictures) {
  assert.ok(existsSync(`js/pictures/${id}.js`), `Zeichnung fehlt: ${id}`);
  for (const p of params) assert.ok(p.text || (p.min <= p.value && p.value <= p.max), `${id}: ${p.name} liegt außerhalb`);
}

// Umriss: Ein Ring hat zwei Linien. In Kreise zerlegt und wieder zusammengesetzt kommt dieselbe Linie heraus.
const [width, height] = [80, 60];
const ring = Uint8Array.from({ length: width * height }, (_, i) => {
  const d = Math.hypot((i % width) - 40, Math.floor(i / width) - 30);
  return d < 20 && d > 8 ? 255 : 0;
});
const lines = contours(ring, width, height);
assert.equal(lines.length, 2);
const points = resample(lines[0], 128);
const circles = circlesOf(points, 60);
points.forEach(([x, y], n) => {
  const [u, v] = draw(circles, (n / 128) * 2 * Math.PI);
  assert.ok(Math.hypot(x - u, y - v) < 0.1);
});

// Muster: Ohne b passiert nichts. Sonnenblume: Kern n liegt bei Wurzel n. Attraktor: verlässt sein Feld nie.
const [a, b, nextA, nextB] = [1, 0, 0, 0].map((v) => new Float32Array(9).fill(v));
react(a, b, nextA, nextB, 4, 3, { feed: 0.04, kill: 0.06 });
assert.ok(Math.abs(nextA[4] - 1) < 1e-6 && Math.abs(nextB[4]) < 1e-6);
assert.ok(Math.abs(Math.hypot(...seed(49, { angle: 137.508 })) - 7) < 1e-9);
let [x, y] = [0.1, 0.1];
for (let n = 0; n < 1000; n += 1) [x, y] = jump(x, y, { a: -1.4, b: 1.6, c: 1, d: 0.7 });
assert.ok(Math.abs(x) <= 2 && Math.abs(y) <= 1.7);

// Pendel: Hängt es still, bleibt es still. Schwarm: Wer zu nah ist, stößt ab, wer weit weg ist, zieht an.
assert.ok(swing(0, 0, 0, 0).every((v) => Math.abs(v) < 1e-9));
const bird = { x: 0, y: 0, vx: 1, vy: 0 };
const push = (distance) => steer(bird, [{ x: distance, y: 0, vx: 1, vy: 0 }], { apart: 1, align: 1, together: 1 })[0];
assert.ok(push(5) < 0 && push(50) > 0);
console.log(`✓ ${ids.length} ids, ${known.size} Einträge, ${content.pictures.length} Bilder, Suche und Regeln in Ordnung`);
