// Editierdistanz: wie viele Tippfehler liegen zwischen a und b? Zelle [i][j] vergleicht die ersten i und j Zeichen.
export function table(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i || j));
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
      if (swapped(a, b, i, j)) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d;
}
const swapped = (a, b, i, j) => i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && a[i - 1] !== b[j - 1];
export const distance = (a, b) => table(a, b)[a.length][b.length];

// Der Weg zurück von rechts unten: welche Änderungen machen aus a das Wort b?
export function path(a, b, d) {
  const cells = [];
  const edits = [];
  let [i, j] = [a.length, b.length];
  while (i || j) {
    cells.push([i, j]);
    if (i && j && a[i - 1] === b[j - 1] && d[i][j] === d[i - 1][j - 1]) [i, j] = [i - 1, j - 1];
    else if (swapped(a, b, i, j) && d[i][j] === d[i - 2][j - 2] + 1) {
      edits.unshift(`${b[j - 2]} und ${b[j - 1]} tauschen`);
      [i, j] = [i - 2, j - 2];
    } else if (i && j && d[i][j] === d[i - 1][j - 1] + 1) {
      edits.unshift(`${a[i - 1]} durch ${b[j - 1]} ersetzen`);
      [i, j] = [i - 1, j - 1];
    } else if (j && d[i][j] === d[i][j - 1] + 1) {
      edits.unshift(`${b[j - 1]} einfügen`);
      j -= 1;
    } else {
      edits.unshift(`${a[i - 1]} löschen`);
      i -= 1;
    }
  }
  return { cells: [...cells, [0, 0]], edits };
}
