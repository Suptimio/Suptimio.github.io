// Prüft die gebaute Seite: aktuell, Verweise und Bilder vorhanden, Verknüpfungen gültig, Suche findet das Richtige.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as content from "../content/index.js";
import { period } from "../js/lib/period.js";
import { distance, path, table } from "../js/lib/distance.js";
import { next } from "../js/lib/life.js";
import { createSearch, entriesFrom } from "../js/lib/search.js";
import { crossings, places, untangle } from "../js/lib/untangle.js";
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

// Kabel: Aus jedem Durcheinander wird es Schritt für Schritt besser, und nichts geht verloren.
const ids4 = content.projects.map((p) => p.id);
const used = content.skills.flatMap((s) => s.items).map((s) => (s.in ?? []).filter((id) => ids4.includes(id))).filter((s) => s.length);
const links = used.flatMap((s, i) => s.map((id) => [i, ids4.indexOf(id)]));
const count = ([left, right]) => crossings(links, places(left), places(right));
const mixed = (n) => Array.from({ length: n }, (_, i) => [Math.random(), i]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
for (let run = 0; run < 200; run += 1) {
  let last = [mixed(used.length), mixed(ids4.length)];
  for (const step of untangle(links, ...last)) {
    assert.ok(count(step) < count(last));
    step.forEach((side, i) => assert.deepEqual(side.toSorted((x, y) => x - y), last[i].toSorted((x, y) => x - y)));
    last = step;
  }
}
assert.deepEqual([...untangle([[0, 1], [1, 0]], [0, 1], [0, 1])].at(-1), [[1, 0], [0, 1]]);
for (const [a, b, steps] of [["javascirpt", "javascript", 1], ["", "git", 3], ["kitten", "sitting", 3], ["git", "git", 0]]) {
  assert.equal(distance(a, b), steps);
  assert.equal(path(a, b, table(a, b)).edits.length, steps);
}
// Ein Blinker kippt von waagerecht nach senkrecht.
const blinker = Uint8Array.from({ length: 25 }, (_, i) => (i > 10 && i < 14 ? 1 : 0));
assert.deepEqual([...blinker.map((_, i) => next(blinker, 5, i))].flatMap((on, i) => (on ? i : [])), [7, 12, 17]);
console.log(`✓ ${ids.length} ids, ${known.size} Einträge, Suche und Algorithmen in Ordnung`);
