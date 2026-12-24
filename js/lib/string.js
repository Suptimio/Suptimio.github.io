// Eine gespannte Saite: Jeder Punkt wird nur von seinen beiden Nachbarn gezogen, daraus läuft die Welle.
export const GRID = 10; // Pixel zwischen zwei Punkten

export const createString = (length) => ({ y: new Float32Array(Math.ceil(length / GRID) + 1), v: new Float32Array(Math.ceil(length / GRID) + 1), moving: false });

export function pluck(string, at, amount) {
  const middle = Math.round(at / GRID);
  for (let i = Math.max(1, middle - 3); i <= Math.min(string.y.length - 2, middle + 3); i += 1) string.v[i] += amount * (1 - Math.abs(i - middle) / 4);
  string.moving = true;
}

export function swing(string) {
  const { y, v } = string;
  let most = 0;
  for (let i = 1; i < y.length - 1; i += 1) v[i] = (v[i] + 0.7 * (y[i - 1] + y[i + 1] - 2 * y[i])) * 0.985;
  for (let i = 1; i < y.length - 1; i += 1) { y[i] = (y[i] + v[i]) * 0.998; most = Math.max(most, Math.abs(y[i]), Math.abs(v[i])); }
  string.moving = most > 0.12;
  if (!string.moving) { y.fill(0); v.fill(0); }
}

export function heightAt(string, at) {
  const i = Math.max(0, Math.min(string.y.length - 1.001, at / GRID)), k = Math.floor(i);
  return string.y[k] + (string.y[k + 1] - string.y[k]) * (i - k);
}
