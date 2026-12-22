// Conways Game of Life auf einem Feld, dessen Ränder zusammenhängen.
export function next(cells, cols, i) {
  const rows = cells.length / cols;
  const x = i % cols;
  const y = (i - x) / cols;
  let around = 0;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (dx || dy) around += cells[((y + dy + rows) % rows) * cols + ((x + dx + cols) % cols)];
    }
  }
  return around === 3 || (cells[i] && around === 2) ? 1 : 0;
}

const GLYPHS = {
  A: ".###. #...# #...# ##### #...# #...# #...#",
  C: ".###. #...# #.... #.... #.... #...# .###.",
  E: "##### #.... #.... ####. #.... #.... #####",
  H: "#...# #...# #...# ##### #...# #...# #...#",
  I: "### .#. .#. .#. .#. .#. ###",
  K: "#...# #..#. #.#.. ##... #.#.. #..#. #...#",
  L: "#.... #.... #.... #.... #.... #.... #####",
  R: "####. #...# #...# ####. #.#.. #..#. #...#",
  S: ".#### #.... #.... .###. ....# ....# ####.",
  U: "#...# #...# #...# #...# #...# #...# .###.",
  " ": "... ... ... ... ... ... ...",
};
// Der Schriftzug als Liste von Zeilen, "#" ist eine lebende Zelle.
export const letters = (text) => Array.from({ length: 7 }, (_, y) => [...text].map((c) => GLYPHS[c].split(" ")[y]).join("."));
