// Selbsttest für die Breitensuche hinter allen Hintergrund-Programmen: node tools/test-grid.mjs
import assert from "node:assert/strict";
import { distances, downhill, nearestFree, route } from "../js/grid.js";

// S = Start, Z = Ziel, # = Wand. Der einzige Weg führt unten herum.
const map = ["S#Z..", ".#.#.", ".#.#.", "...#."];
const cols = map[0].length;
const text = map.join("");
const solid = Uint8Array.from(text, (c) => (c === "#" ? 1 : 0));
const from = text.indexOf("S"), to = text.indexOf("Z");

const dist = distances(solid, cols, [to]);
assert.equal(dist[from], 8);
assert.equal(dist[1], -1, "Wände haben keinen Abstand");

const path = route(solid, cols, from, to);
assert.equal(path.length, 9);
assert.ok(path.every((i) => !solid[i]), "der Weg geht nie durch eine Wand");
assert.ok(path.slice(1).every((i, k) => [1, cols].includes(Math.abs(i - path[k]))), "immer nur zum Nachbarn");

assert.equal(downhill(dist, cols, to), to, "am Ziel bleibt man stehen");
// Zeilenende und nächster Zeilenanfang liegen im Array nebeneinander, sind aber keine Nachbarn.
assert.equal(distances(new Uint8Array(6), 3, [2])[3], 3);
assert.deepEqual(route(Uint8Array.from([0, 1, 0]), 3, 0, 2), [], "kein Weg ergibt eine leere Liste");
assert.equal(nearestFree(solid, cols, 1, 0), 0);

console.log("Raster: alles in Ordnung");
