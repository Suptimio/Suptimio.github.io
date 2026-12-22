import assert from "node:assert/strict";
import { lengthAt, ribbon, setWord } from "../js/lanes.js";

const arcs = (d) => [...d.matchAll(/A([\d.]+) [\d.]+ 0 0 (\d)/g)].map((m) => [Number(m[1]), Number(m[2])]);

// Rechtskurve: Die rechte Linie läuft innen, also mit kleinerem Radius um denselben Mittelpunkt.
const corner = [[0, 0], [100, 0], [100, 100]];
assert.deepEqual(arcs(ribbon(corner, 20)), [[20, 1]]);
assert.deepEqual(arcs(ribbon(corner, 20, 5)), [[15, 1]]);
assert.deepEqual(arcs(ribbon(corner, 20, -5)), [[25, 1]]);
assert.equal(ribbon(corner, 20, 5), "M0 5L80 5A15 15 0 0 1 95 20L95 100");
// Zu enge Strecken verkleinern den Radius, statt übereinander zu laufen.
assert.deepEqual(arcs(ribbon([[0, 0], [50, 0], [50, 10], [0, 10]], 20)), [[5, 1], [5, 1]]);

// Kein Buchstabe darf so eng sein, dass innere Linien ihren Radius verlieren.
for (const w of [9, 16]) {
  for (const word of ["LUKAS", "ALISCHER", "404"]) {
    for (const { char, strokes } of setWord(word, w).letters) {
      for (const stroke of strokes) {
        for (const offset of [-2, 2]) {
          const d = ribbon(stroke, 7, offset);
          assert.ok(!d.includes("NaN"), char);
          for (const [r] of arcs(d)) assert.ok(r > 0.4, `${char} bei Breite ${w}: Radius ${r}`);
        }
      }
    }
  }
}

const samples = [{ y: 10, length: 0 }, { y: 10, length: 50 }, { y: 30, length: 70 }];
assert.deepEqual([5, 10, 29, 99].map((y) => lengthAt(samples, y)), [0, 50, 69, 70]);
console.log("Linien bleiben parallel, alle Buchstaben sind sauber.");
