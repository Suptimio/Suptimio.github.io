import assert from "node:assert/strict";
import { MODES, createGrains, fieldFromMask, fieldFromMode, frequency, step } from "../js/grains.js";

const meanAmplitude = ({ n, ax, ay, pos }, { u, w, h }) => {
  let sum = 0;
  for (let i = 0; i < n * 3; i += 3) {
    sum += Math.abs(u[Math.round(((pos[i + 1] / ay + 1) / 2) * (h - 1)) * w + Math.round(((pos[i] / ax + 1) / 2) * (w - 1))]);
  }
  return sum / n;
};
const run = (field, ax, ay) => {
  const grains = createGrains(3000, ax, ay);
  const before = meanAmplitude(grains, field);
  for (let i = 0; i < 420; i++) step(grains, field, 1, 1 / 60);
  for (let i = 0; i < 180; i++) step(grains, field, 0, 1 / 60);
  assert.equal(step(grains, field, 0, 1 / 60), 0, "Sand muss zur Ruhe kommen");
  assert.ok(grains.pos.every(Number.isFinite));
  return [before, meanAmplitude(grains, field), grains];
};

assert.deepEqual(MODES.map(frequency), MODES.map(frequency).sort((a, b) => a - b), "Töne steigen an");
for (const mode of MODES) {
  const [before, after] = run(fieldFromMode(mode), 1, 1);
  assert.ok(after < before * 0.3, `Figur ${mode}: ${before.toFixed(2)} → ${after.toFixed(2)}`);
}
const [w, h] = [200, 80];
const mask = Array.from({ length: w * h }, (_, i) => i % w > 90 && i % w < 110);
const [, , { n, pos }] = run(fieldFromMask(mask, w, h), 2.5, 1);
let inside = 0;
for (let i = 0; i < n * 3; i += 3) if (Math.abs(pos[i]) < 0.29) inside++;
assert.ok(inside > n * 0.95, `Schrift: nur ${inside} von ${n} Körnern liegen im Buchstaben`);
console.log(`Sand sammelt sich an den Knotenlinien (${MODES.length} Figuren und Schrift geprüft).`);
