// Prüft die gebaute Seite: aktuell, Verweise und Bilder vorhanden, Verknüpfungen gültig, Suche findet das Richtige.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as content from "../content/index.js";
import { period } from "../js/lib/period.js";
import { distance } from "../js/lib/distance.js";
import { createFlock, land, NEAR, step } from "../js/lib/flock.js";
import { createString, pluck, swing } from "../js/lib/string.js";
import lake from "../js/scenes/lake.js";
import meadow from "../js/scenes/meadow.js";
import slime from "../js/scenes/slime.js";
import tree from "../js/scenes/tree.js";
import { createSearch, entriesFrom } from "../js/lib/search.js";
import { output, read } from "./build.mjs";

const page = await read("index.html");
assert.equal(page, output, 'index.html ist nicht aktuell. Bitte "npm run build" ausführen.');

const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, "Eine id kommt doppelt vor");
for (const [, name] of page.matchAll(/data-scene="([^"]+)"/g)) assert.ok(existsSync(`js/scenes/${name}.js`), `Szene fehlt: ${name}`);
for (const { title, target } of Object.values(content.scenes)) assert.ok(ids.includes(target), `${title}: Ziel fehlt: #${target}`);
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

assert.equal(first("boids"), "Der Schwarm");
assert.equal(first("schleimpilz"), "Der Schleimpilz");
for (const [a, b, steps] of [["javascirpt", "javascript", 1], ["", "git", 3], ["kitten", "sitting", 3], ["git", "git", 0]]) assert.equal(distance(a, b), steps);

// Schwarm: mit festem Zufall, damit der Test immer gleich läuft.
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const [width, height] = [900, 600];
const flock = createFlock(500, width, height, random);
const seats = { x: [200, 400, 600], y: [500, 500, 1500], taken: [0, 0, 0], open: [0, 1, 2], scroll: 0 };
const world = (more) => ({ width, height, seats, threats: [], calm: [], rules: { apart: true, align: true, together: true }, home: { x: 450, y: 250, rx: 250, ry: 150 }, ...more });
const fly = (steps, more) => { for (let n = 0; n < steps; n += 1) step(flock, world(more)); };
// Wie einig sind sich Nachbarn über die Richtung? 1 heißt: alle gleich.
const unity = () => {
  let sum = 0, pairs = 0;
  for (let i = 0; i < flock.count; i += 1) for (let k = i * NEAR; k < (i + 1) * NEAR; k += 1) {
    const o = flock.near[k];
    if (o < 0) continue;
    sum += (flock.vx[i] * flock.vx[o] + flock.vy[i] * flock.vy[o]) / (Math.hypot(flock.vx[i], flock.vy[i]) * Math.hypot(flock.vx[o], flock.vy[o]));
    pairs += 1;
  }
  return sum / pairs;
};
fly(300);
assert.ok([...flock.x, ...flock.y].every(Number.isFinite));
assert.ok(unity() > 0.9, "Nachbarn fliegen nicht in dieselbe Richtung");
fly(300, { rules: { apart: true, align: false, together: true } });
assert.ok(unity() < 0.8, "Ohne die Regel müsste die Richtung auseinanderlaufen");
// Landen: nur auf sichtbaren Plätzen, höchstens ein Vogel je Platz. Der Falke scheucht sie auf.
land(flock, seats, height, 200);
fly(400);
assert.deepEqual(seats.taken, [1, 1, 0]);
assert.equal(flock.sits.reduce((a, b) => a + b), 2);
fly(2, { threats: [{ x: 200, y: 490, reach: 150, force: 0.9, startles: true }] });
assert.deepEqual(seats.taken, [0, 1, 0]);

// Hintergründe der Abschnitte: Jeder muss tun, was sein Text verspricht.
const away = { x: 0, y: 0, on: false, moved: 0 };
const string = createString(400);
pluck(string, 200, 4);
swing(string);
assert.ok(string.moving);
for (let n = 0; n < 3000 && string.moving; n += 1) swing(string);
assert.ok(!string.moving && string.y.every((y) => y === 0), "Die Saite kommt nicht zur Ruhe");

const water = lake({ width: 600, height: 300, random });
for (let n = 0; n < 3000; n += 1) water.step({ x: 300, y: 150, on: true, moved: 30 });
assert.ok(water.level.every((y) => Math.abs(y) < 200), "Die Wellen schaukeln sich auf");

const oak = tree({ width: 320, height: 500, random });
let grown = 0;
while (oak.step() !== false) grown += 1;
assert.ok(grown < 430 && oak.perches.length > 80, "Der Baum hat kaum Platz für Blätter");
assert.ok(oak.nodes.every(({ x, y }) => x > -5 && x < 325 && y > -5 && y <= 500), "Der Baum wächst aus dem Bild");
assert.ok(oak.nodes[1].thick < 30, "Der Stamm ist zu dick");

// Glühwürmchen: 1 heißt, alle blinken im selben Takt.
const field = meadow({ width: 900, height: 400, random });
const inStep = () => Math.hypot(...["cos", "sin"].map((f) => field.flies.reduce((sum, { phase }) => sum + Math[f](2 * Math.PI * phase), 0))) / field.flies.length;
const before = inStep();
let synced = 0;
while (inStep() < 0.95 && synced < 60 * 60) { field.step(away); synced += 1; }
assert.ok(before < 0.5 && inStep() >= 0.95, "Die Glühwürmchen finden keinen gemeinsamen Takt");

// Schleimpilz: Aus gleichmäßig verstreuten Punkten werden Wege, die Spur sammelt sich auf wenig Fläche.
const mold = slime({ width: 500, height: 400, random });
for (let n = 0; n < 900; n += 1) mold.step(away);
const trail = [...mold.trail()].sort((a, b) => b - a), total = trail.reduce((a, b) => a + b);
const share = trail.slice(0, trail.length * 0.2).reduce((a, b) => a + b) / total;
assert.ok(share > 0.6, "Der Schleimpilz bildet keine Wege");
if (process.argv.includes("-v")) console.log({ grown, nodes: oak.nodes.length, perches: oak.perches.length, trunk: oak.nodes[1].thick, synced: synced / 60, share });
console.log(`✓ ${ids.length} ids, ${known.size} Einträge, Suche, Schwarm und Hintergründe in Ordnung`);
