// Prüft die gebaute Seite: aktuell, Verweise und Bilder vorhanden. Dazu alle Prüfungen aus js/lib/tests.js, die auch im Browser laufen.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import * as content from "../content/index.js";
import { tests } from "../js/lib/tests.js";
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
assert.deepEqual(Object.keys(content.systems).sort(), content.projects.map((p) => p.id).sort(), "Jedes Projekt braucht genau einen Plan in content/systems.js");

for (const [name, run] of tests) {
  try { run(); } catch (error) { throw new Error(`${name}: ${error.message}`); }
}
console.log(`✓ ${ids.length} ids, ${content.projects.length} Projekte, ${tests.length} Prüfungen aus js/lib/tests.js in Ordnung`);
