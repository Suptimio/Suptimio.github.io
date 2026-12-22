// Prüft die gebaute Seite: aktuell, Verweise und Bilder vorhanden, Verknüpfungen gültig, Suche findet das Richtige.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as content from "../content/index.js";
import { period } from "../js/lib/period.js";
import { createSearch, entriesFrom } from "../js/lib/search.js";
import { output, read } from "./build.mjs";

const page = await read("index.html");
assert.equal(page, output, 'index.html ist nicht aktuell. Bitte "npm run build" ausführen.');

const ids = [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, "Eine id kommt doppelt vor");
for (const [, target] of page.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
  if (/^(https:|mailto:)/.test(target)) continue;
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
console.log(`✓ ${ids.length} ids, ${known.size} Einträge, Suche in Ordnung`);
